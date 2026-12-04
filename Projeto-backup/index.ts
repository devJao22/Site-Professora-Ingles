// Edge Function: avisa a professora por e-mail quando um novo aluno se cadastra.
// Chamada por um Database Webhook (INSERT na tabela profiles).

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

Deno.serve(async (req) => {
  if (req.headers.get('x-webhook-secret') !== Deno.env.get('WEBHOOK_SECRET')) {
    return new Response('forbidden', { status: 403 });
  }
  const { record } = await req.json();
  if (!record || record.role === 'teacher') return new Response('skip');

  const site = Deno.env.get('SITE_URL') ?? '';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
    },
    body: JSON.stringify({
      from: 'English Lari <onboarding@resend.dev>',
      to: [Deno.env.get('TEACHER_EMAIL')],
      subject: `Novo aluno aguardando aprovação: ${String(record.name ?? '').replace(/[\r\n]/g, ' ')}`,
      html: `<p><b>${esc(record.name)}</b> acabou de criar uma conta e está aguardando a sua aprovação.</p>
             <p><a href="${esc(site)}">Abrir o site e aceitar ou recusar</a></p>`,
    }),
  });
  return new Response(await res.text(), { status: res.ok ? 200 : 500 });
});