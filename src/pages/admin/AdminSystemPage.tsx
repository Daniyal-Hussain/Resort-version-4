import React, { useCallback, useEffect, useState } from 'react';
import { Alert } from '@mui/material';
import {
  Activity,
  Bell,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { AdminLayout } from '@/src/pages/admin/AdminLayout';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Switch } from '@/src/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/src/components/ui/table';
import { adminApi, adminDownloadBlob } from '@/src/lib/api';

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface EmailStatusPayload {
  mode: 'smtp' | 'log' | 'memory';
  source: 'env' | 'settings' | 'none' | 'memory';
  host: string;
  port: number;
  secure: boolean;
  user: string;
  hasPass: boolean;
  from: string;
  adminRecipients: string[];
  hotelEmail: string;
  recentDeliveries: Array<{
    at: string;
    to: string[];
    subject: string;
    ok: boolean;
    category: string;
    detail?: string;
    messageId?: string;
  }>;
  settings: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    hasPass: boolean;
    from: string;
    adminNotifyEmails: string;
    notifyOnBooking: boolean;
    notifyOnOrder: boolean;
    notifyOnAccount: boolean;
  };
}

export function AdminSystemPage() {
  const [status, setStatus] = useState<any | null>(null);
  const [backups, setBackups] = useState<any[]>([]);
  const [emailStatus, setEmailStatus] = useState<EmailStatusPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [backingUp, setBackingUp] = useState(false);
  const [testingAlert, setTestingAlert] = useState(false);

  // SMTP form state
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('465');
  const [smtpSecure, setSmtpSecure] = useState(true);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [smtpFrom, setSmtpFrom] = useState('');
  const [adminNotifyEmails, setAdminNotifyEmails] = useState('');
  const [notifyOnBooking, setNotifyOnBooking] = useState(true);
  const [notifyOnOrder, setNotifyOnOrder] = useState(true);
  const [notifyOnAccount, setNotifyOnAccount] = useState(true);
  const [savingEmail, setSavingEmail] = useState(false);
  const [testRecipient, setTestRecipient] = useState('');
  const [testingEmail, setTestingEmail] = useState(false);

  const hydrateEmailForm = useCallback((e: EmailStatusPayload) => {
    setEmailStatus(e);
    setSmtpHost(e.settings?.host || e.host || '');
    setSmtpPort(String(e.settings?.port || e.port || 465));
    setSmtpSecure(Boolean(e.settings?.host ? e.settings.secure : e.secure));
    setSmtpUser(e.settings?.user || e.user || '');
    setSmtpPass('');
    setSmtpFrom(e.settings?.from || e.from || '');
    setAdminNotifyEmails(e.settings?.adminNotifyEmails || '');
    setNotifyOnBooking(e.settings?.notifyOnBooking !== false);
    setNotifyOnOrder(e.settings?.notifyOnOrder !== false);
    setNotifyOnAccount(e.settings?.notifyOnAccount !== false);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, b, e] = await Promise.all([
        adminApi<any>('/admin/system/status'),
        adminApi<{ items: any[] }>('/admin/system/backups'),
        adminApi<EmailStatusPayload>('/admin/system/email'),
      ]);
      setStatus(s);
      setBackups(b.items || []);
      hydrateEmailForm(e);
    } catch (err: any) {
      toast.error(err.message || 'Could not load system diagnostics');
    } finally {
      setLoading(false);
    }
  }, [hydrateEmailForm]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveEmailSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingEmail(true);
    try {
      const payload: Record<string, unknown> = {
        host: smtpHost.trim(),
        port: Number(smtpPort) || 587,
        secure: smtpSecure,
        user: smtpUser.trim(),
        from: smtpFrom.trim(),
        adminNotifyEmails: adminNotifyEmails.trim(),
        notifyOnBooking,
        notifyOnOrder,
        notifyOnAccount,
      };
      if (smtpPass.trim()) {
        payload.pass = smtpPass;
      }
      const updated = await adminApi<EmailStatusPayload>('/admin/system/email', {
        method: 'PUT',
        body: payload,
      });
      hydrateEmailForm(updated);
      toast.success('Email & notification settings saved');
    } catch (err: any) {
      toast.error(err.message || 'Could not save email settings');
    } finally {
      setSavingEmail(false);
    }
  }

  async function sendTestEmail() {
    setTestingEmail(true);
    try {
      const res = await adminApi<any>('/admin/system/email/test', {
        method: 'POST',
        body: testRecipient.trim() ? { to: testRecipient.trim() } : {},
      });
      if (res.status) {
        hydrateEmailForm(res.status);
      }
      if (res.ok) {
        toast.success(res.message || 'Test email sent!');
      } else {
        toast.error(res.message || 'Test email could not be sent');
      }
    } catch (err: any) {
      toast.error(err.message || 'Test email failed');
    } finally {
      setTestingEmail(false);
    }
  }

  async function triggerBackup() {
    setBackingUp(true);
    try {
      const res = await adminApi<any>('/admin/system/backups/run', { method: 'POST' });
      toast.success(`Backup saved: ${res.filename} (${formatBytes(res.sizeBytes)})`);
      await load();
    } catch (err: any) {
      toast.error(err.message || 'Database backup failed');
    } finally {
      setBackingUp(false);
    }
  }

  async function triggerTestAlert() {
    setTestingAlert(true);
    try {
      await adminApi('/admin/system/alerts/test', { method: 'POST' });
      toast.success('Verification alert dispatched');
      await load();
    } catch (err: any) {
      toast.error(err.message || 'Alert verification failed');
    } finally {
      setTestingAlert(false);
    }
  }

  async function downloadBackup(filename: string) {
    try {
      const blob = await adminDownloadBlob(
        `/admin/system/backups/${encodeURIComponent(filename)}`,
        'Download failed',
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.error(err.message || 'Could not download backup');
    }
  }

  const smtpConnected = emailStatus?.mode === 'smtp';

  return (
    <AdminLayout title="System & Backups">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold">Observability, Email &amp; Backups</h1>
            <p className="text-sm text-muted-foreground">
              SMTP email notifications, live admin alerts, Pino logging, uptime monitoring, and database backups.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={load} disabled={loading}>
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={triggerTestAlert} disabled={testingAlert}>
              <Bell className="h-4 w-4" />
              {testingAlert ? 'Sending…' : 'Send Test Alert'}
            </Button>
            <Button variant="accent" size="sm" onClick={triggerBackup} disabled={backingUp}>
              <Database className="h-4 w-4" />
              {backingUp ? 'Running Backup…' : 'Run Backup Now'}
            </Button>
          </div>
        </div>

        {status && !status.ok && (
          <Alert severity="error">Database health check is degraded: {status.dbError || 'Connection error'}</Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5 space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Service Health</span>
                <Activity className="h-4 w-4 text-accent" />
              </div>
              <p className="font-display text-2xl font-semibold flex items-center gap-2">
                <CheckCircle2 className={`h-5 w-5 ${status?.ok ? 'text-emerald-600' : 'text-destructive'}`} />
                {status ? (status.ok ? 'Healthy' : 'Degraded') : '—'}
              </p>
              <p className="text-xs text-muted-foreground">
                DB {status?.dbDialect || '—'} · {status?.dbLatencyMs ?? '—'} ms · Uptime {status?.uptimeSeconds ?? 0}s
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Email Delivery (SMTP)</span>
                <Mail className="h-4 w-4 text-accent" />
              </div>
              <p className="font-display text-2xl font-semibold">
                {emailStatus ? (smtpConnected ? 'Live SMTP' : 'Not Configured') : '—'}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {smtpConnected
                  ? `${emailStatus?.host}:${emailStatus?.port} (${emailStatus?.source === 'env' ? 'Env' : 'Settings'})`
                  : 'Configure SMTP below or in Hostinger Env'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Crash &amp; Log Pipeline</span>
                <ShieldCheck className="h-4 w-4 text-accent" />
              </div>
              <p className="font-display text-2xl font-semibold">
                {status?.sentry?.initialized ? 'Sentry Active' : 'Pino JSON'}
              </p>
              <p className="text-xs text-muted-foreground">
                Log level: {status?.logging?.level || 'info'} · 5xx (15m): {status?.errorsLast15m ?? 0}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Backups &amp; Storage</span>
                <HardDrive className="h-4 w-4 text-accent" />
              </div>
              <p className="font-display text-2xl font-semibold tabular-nums">
                {backups.length} {backups.length === 1 ? 'archive' : 'archives'}
              </p>
              <p className="text-xs text-muted-foreground capitalize">
                Storage: {status?.storage?.configured ? status.storage.provider : 'Local Disk'} · Alerts: {emailStatus?.adminRecipients?.length ?? 0}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Email & SMTP Notification Console */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle className="font-display text-2xl flex items-center gap-2">
                  <Mail className="h-5 w-5 text-accent" />
                  Email &amp; Admin Notifications (SMTP)
                </CardTitle>
                <CardDescription className="mt-1">
                  Send instant email alerts to management when a new client registers, books a room, or places a food order.
                  Works with Hostinger Email (<code>smtp.hostinger.com:465</code>) or Gmail App Passwords (<code>smtp.gmail.com:465</code>).
                </CardDescription>
              </div>
              <span
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  smtpConnected
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {smtpConnected ? 'SMTP Ready' : 'SMTP Not Configured'}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {emailStatus?.source === 'env' && (
              <Alert severity="info">
                Active SMTP server (<code>{emailStatus.host}:{emailStatus.port}</code>) is currently loaded from server environment variables. Notification toggles and extra admin recipients below still apply immediately.
              </Alert>
            )}

            <form onSubmit={saveEmailSettings} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>SMTP Host</Label>
                  <Input
                    value={smtpHost}
                    onChange={(e) => setSmtpHost(e.target.value)}
                    placeholder="smtp.hostinger.com or smtp.gmail.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>SMTP Port</Label>
                  <Input
                    type="number"
                    min={1}
                    max={65535}
                    value={smtpPort}
                    onChange={(e) => setSmtpPort(e.target.value)}
                    placeholder="465"
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5 sm:mt-6">
                  <div>
                    <Label className="text-sm font-medium">Use SSL / TLS (Port 465)</Label>
                    <p className="text-[11px] text-muted-foreground">Disable for STARTTLS on port 587</p>
                  </div>
                  <Switch checked={smtpSecure} onCheckedChange={setSmtpSecure} />
                </div>

                <div className="space-y-1.5">
                  <Label>SMTP Username / Email</Label>
                  <Input
                    value={smtpUser}
                    onChange={(e) => setSmtpUser(e.target.value)}
                    placeholder="bookings@oasisresortskardu.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>
                    SMTP Password / App Password{' '}
                    {emailStatus?.settings?.hasPass && (
                      <span className="text-xs text-emerald-600 dark:text-emerald-400">(Saved)</span>
                    )}
                  </Label>
                  <Input
                    type="password"
                    value={smtpPass}
                    onChange={(e) => setSmtpPass(e.target.value)}
                    placeholder={emailStatus?.settings?.hasPass ? 'Leave blank to keep existing password' : 'Enter SMTP password'}
                    autoComplete="new-password"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Sender (&ldquo;From&rdquo;) Address</Label>
                  <Input
                    value={smtpFrom}
                    onChange={(e) => setSmtpFrom(e.target.value)}
                    placeholder="Oasis Resort Skardu <bookings@oasisresortskardu.com>"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Extra Admin Alert Email Recipients (comma-separated)</Label>
                <Input
                  value={adminNotifyEmails}
                  onChange={(e) => setAdminNotifyEmails(e.target.value)}
                  placeholder="manager@oasisresortskardu.com, kitchen@oasisresortskardu.com"
                />
                <p className="text-xs text-muted-foreground">
                  Active recipients (Hotel Email + Super Admins + above list):{' '}
                  <span className="font-mono text-foreground">
                    {emailStatus?.adminRecipients?.length
                      ? emailStatus.adminRecipients.join(', ')
                      : 'None found'}
                  </span>
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">New Room Bookings</p>
                    <p className="text-xs text-muted-foreground">Email admin on online/new bookings</p>
                  </div>
                  <Switch checked={notifyOnBooking} onCheckedChange={setNotifyOnBooking} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">Guest Food Orders</p>
                    <p className="text-xs text-muted-foreground">Email admin &amp; guest on order</p>
                  </div>
                  <Switch checked={notifyOnOrder} onCheckedChange={setNotifyOnOrder} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">New Client / Staff Accounts</p>
                    <p className="text-xs text-muted-foreground">Alert on first-time client or staff</p>
                  </div>
                  <Switch checked={notifyOnAccount} onCheckedChange={setNotifyOnAccount} />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    type="email"
                    value={testRecipient}
                    onChange={(e) => setTestRecipient(e.target.value)}
                    placeholder="Test email recipient (optional)"
                    className="w-64"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={sendTestEmail} disabled={testingEmail}>
                    <Send className="h-3.5 w-3.5" />
                    {testingEmail ? 'Sending Test…' : 'Send Test Email'}
                  </Button>
                </div>
                <Button type="submit" variant="accent" size="sm" disabled={savingEmail}>
                  <CheckCircle2 className="h-4 w-4" />
                  {savingEmail ? 'Saving…' : 'Save Email Settings'}
                </Button>
              </div>
            </form>

            {emailStatus?.recentDeliveries && emailStatus.recentDeliveries.length > 0 && (
              <div className="space-y-2 border-t border-border pt-4">
                <h3 className="text-sm font-semibold">Recent Email Delivery Log</h3>
                <div className="overflow-x-auto rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Time</TableHead>
                        <TableHead>Recipients</TableHead>
                        <TableHead>Subject</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Detail</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {emailStatus.recentDeliveries.slice(0, 12).map((d, idx) => (
                        <TableRow key={`${d.at}-${idx}`}>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {new Date(d.at).toLocaleString()}
                          </TableCell>
                          <TableCell className="font-mono text-xs">{(d.to || []).join(', ') || '—'}</TableCell>
                          <TableCell className="text-xs font-medium max-w-xs truncate">{d.subject}</TableCell>
                          <TableCell>
                            <span
                              className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
                                d.ok
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-destructive/15 text-destructive'
                              }`}
                            >
                              {d.ok ? 'Accepted' : d.category || 'Failed'}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                            {d.detail || d.messageId || '—'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl">Automated Database Backups</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Archive File</TableHead>
                  <TableHead>Created (UTC)</TableHead>
                  <TableHead className="text-right">Compressed Size</TableHead>
                  <TableHead className="text-right">Download</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {backups.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                      No backup archives created yet. Click &ldquo;Run Backup Now&rdquo; to generate the first snapshot.
                    </TableCell>
                  </TableRow>
                ) : (
                  backups.map((b) => (
                    <TableRow key={b.filename}>
                      <TableCell className="font-mono text-xs font-medium">{b.filename}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{new Date(b.createdAt).toLocaleString()}</TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">{formatBytes(b.sizeBytes)}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" onClick={() => downloadBackup(b.filename)}>
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {status?.alerts?.recent?.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-2xl">Recent Monitoring Alerts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {status.alerts.recent.map((a: any) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-xs">
                  <div>
                    <p className="font-semibold text-foreground">
                      [{String(a.severity || 'info').toUpperCase()}] {a.title}
                    </p>
                    <p className="text-muted-foreground">{a.message}</p>
                  </div>
                  <span className="font-mono text-muted-foreground">{new Date(a.at).toLocaleString()}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
