import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { AccountAccessRequest, RequestStatus } from '../../entities/account-access-request.entity';
import { ConfigurationsService } from '../configurations/configurations.service';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor(private configService: ConfigService, private configurationsService: ConfigurationsService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('email.host'),
      port: this.configService.get<number>('email.port'),
      secure: this.configService.get<boolean>('email.secure'),
      auth: {
        user: this.configService.get<string>('email.user'),
        pass: this.configService.get<string>('email.password'),
      },
    });
  }

  private async getBranding(): Promise<{ brandName: string; logoUrl?: string; primaryColor: string; contactEmail?: string }> {
    let brandName = 'Descubra Moçambique';
    let logoUrl: string | undefined;
    let primaryColor = '#1976d2';
    let contactEmail: string | undefined;
    try {
      const siteTitle = await this.configurationsService.findByType('site_title');
      if (siteTitle?.value) brandName = siteTitle.value;
    } catch {}
    try {
      const siteLogo = await this.configurationsService.findByType('site_logo');
      if (siteLogo?.value) {
        const v = String(siteLogo.value).trim();
        if (/^https?:\/\//i.test(v)) {
          logoUrl = v;
        } else {
          const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
          logoUrl = v.startsWith('/') ? `${frontendUrl}${v}` : `${frontendUrl}/${v}`;
        }
      }
    } catch {}
    try {
      const themeColor = await this.configurationsService.findByType('theme_color');
      if (themeColor?.value) primaryColor = themeColor.value;
    } catch {}
    try {
      const contactEmailCfg = await this.configurationsService.findByType('contact_email');
      if (contactEmailCfg?.value) contactEmail = contactEmailCfg.value;
    } catch {}
    return { brandName, logoUrl, primaryColor, contactEmail };
  }

  async sendNewMessageNotification(
    to: string,
    providerName: string,
    touristName: string,
    messageContent: string,
  ): Promise<void> {
    const branding = await this.getBranding();
    const subject = `Nova mensagem de ${touristName} para ${providerName}`;
    const html = this.renderEmail(
      'Nova Mensagem Recebida',
      `Você recebeu uma nova mensagem de ${touristName}.`,
      `<p style="color:#374151; font-size:16px; line-height:24px;">Olá,</p>
       <p style="color:#374151; font-size:16px; line-height:24px;">Você recebeu uma nova mensagem de <strong>${touristName}</strong> referente ao provedor <strong>${providerName}</strong>.</p>
       <div style="background-color:#f9fafb; padding:16px; border-radius:8px; margin:16px 0;">
         <p style="margin:0; color:#4b5563; font-style:italic;">"${messageContent}"</p>
       </div>
       <p style="color:#374151; font-size:16px; line-height:24px;">Aceda à plataforma para responder.</p>`,
      'Ver Mensagens',
      `${this.configService.get<string>('FRONTEND_URL')}/provider/messages`,
      branding,
    );

    await this.transporter.sendMail({
      from: `"${branding.brandName}" <${this.configService.get<string>('email.user')}>`,
      to,
      subject,
      html,
    });
  }

  async sendReplyNotification(
    to: string,
    providerName: string,
    messageContent: string,
  ): Promise<void> {
    const branding = await this.getBranding();
    const subject = `Nova resposta de ${providerName}`;
    const html = this.renderEmail(
      'Nova Resposta Recebida',
      `Você recebeu uma resposta de ${providerName}.`,
      `<p style="color:#374151; font-size:16px; line-height:24px;">Olá,</p>
       <p style="color:#374151; font-size:16px; line-height:24px;">Você recebeu uma nova resposta do provedor <strong>${providerName}</strong>.</p>
       <div style="background-color:#f9fafb; padding:16px; border-radius:8px; margin:16px 0;">
         <p style="margin:0; color:#4b5563; font-style:italic;">"${messageContent}"</p>
       </div>
       <p style="color:#374151; font-size:16px; line-height:24px;">Aceda à plataforma para responder.</p>`,
      'Ver Mensagens',
      `${this.configService.get<string>('FRONTEND_URL')}/messages`,
      branding,
    );

    await this.transporter.sendMail({
      from: `"${branding.brandName}" <${this.configService.get<string>('email.user')}>`,
      to,
      subject,
      html,
    });
  }

  private renderEmail(title: string, preheader: string, bodyHtml: string, ctaLabel?: string, ctaUrl?: string, branding?: { brandName: string; logoUrl?: string; primaryColor: string; contactEmail?: string }): string {
    const b = branding || { brandName: 'Descubra Moçambique - Plataforma de Turismo', primaryColor: '#1976d2' };
    const headerBrand = b.logoUrl
      ? `<img src="${b.logoUrl}" alt="${b.brandName}" style="max-height:40px; display:block;" />`
      : `<span style="font-size:18px; font-weight:bold; color:#ffffff;">${b.brandName}</span>`;
    const ctaButton = ctaLabel && ctaUrl
      ? `<tr><td align="center" style="padding: 20px 0 0 0;">
            <a href="${ctaUrl}" style="background:${b.primaryColor}; color:#ffffff; text-decoration:none; padding:12px 20px; border-radius:6px; display:inline-block; font-weight:600;">${ctaLabel}</a>
         </td></tr>`
      : '';
    const footerContact = b.contactEmail
      ? `<p style="margin:0; color:#6b7280; font-size:12px;">Contacto: <a href="mailto:${b.contactEmail}" style="color:#6b7280; text-decoration:none;">${b.contactEmail}</a></p>`
      : '';
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    return `<!DOCTYPE html>
<html lang="pt">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="x-apple-disable-message-reformatting" />
<title>${title}</title>
<style>
  html, body { margin:0; padding:0; }
  @media only screen and (max-width: 600px) { .container { width:100% !important; } }
</style>
</head>
<body style="background:#f3f4f6; font-family: Arial, sans-serif;">
  <div style="display:none; max-height:0px; overflow:hidden;">${preheader}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f3f4f6;">
    <tr>
      <td align="center" style="padding: 24px 12px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="600" class="container" style="width:600px; max-width:100%; background:#ffffff; border-radius:10px; overflow:hidden; box-shadow:0 1px 4px rgba(0,0,0,0.06);">
          <tr>
            <td style="background:${b.primaryColor}; padding:16px 20px;" align="left">
              ${headerBrand}
            </td>
          </tr>
          <tr>
            <td style="padding: 24px 20px;">
              <h2 style="margin:0 0 12px 0; font-size:22px; color:#111827;">${title}</h2>
              ${bodyHtml}
            </td>
          </tr>
          ${ctaButton}
          <tr>
            <td style="padding: 16px 20px; border-top:1px solid #e5e7eb;" align="left">
              <p style="margin:0 0 6px 0; color:#6b7280; font-size:12px;">© ${new Date().getFullYear()} ${b.brandName}</p>
              ${footerContact}
              <p style="margin:6px 0 0 0; color:#9ca3af; font-size:11px;">Este é um e‑mail automático. Não responda.</p>
              <p style="margin:6px 0 0 0; color:#9ca3af; font-size:11px;"><a href="${frontendUrl}" style="color:#9ca3af; text-decoration:none;">Visitar o site</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  async sendPasswordResetEmail(
    email: string,
    resetToken: string,
  ): Promise<void> {
    const branding = await this.getBranding();
    const frontend = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    const resetUrl = `${frontend}/reset-password?token=${resetToken}`;
    const details = `
      <p style="margin:0 0 10px 0; color:#374151;">Recebemos um pedido para repor a sua palavra‑passe.</p>
      <p style="margin:0 0 10px 0; color:#374151;">Use o botão abaixo para proceder. O link expira em 1 hora.</p>
    `;
    const html = this.renderEmail(
      'Pedido de reposição de palavra‑passe',
      'Utilize o botão para repor a palavra‑passe.',
      details,
      'Repor palavra‑passe',
      resetUrl,
      branding,
    );
    await this.transporter.sendMail({ from: this.configService.get<string>('email.from'), to: email, subject: 'Reposição de palavra‑passe', html });
  }

  async sendWelcomeEmail(email: string, name: string): Promise<void> {
    const branding = await this.getBranding();
    const frontend = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    const details = `
      <p style="margin:0 0 8px 0; color:#374151;">Olá ${name},</p>
      <p style="margin:0 0 8px 0; color:#374151;">Obrigado por se registar na nossa plataforma. Estamos muito satisfeitos por tê‑lo connosco.</p>
      <p style="margin:0; color:#374151;">Explore os nossos conteúdos e serviços disponíveis.</p>
    `;
    const html = this.renderEmail('Bem‑vindo à plataforma', 'Bem‑vindo(a)!', details, 'Explorar', frontend, branding);
    await this.transporter.sendMail({ from: this.configService.get<string>('email.from'), to: email, subject: 'Bem‑vindo à plataforma', html });
  }

  async sendAdminWelcomeEmail(email: string, name: string): Promise<void> {
    const branding = await this.getBranding();
    const frontend = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    const details = `
      <p style="margin:0 0 8px 0; color:#374151;">Olá ${name},</p>
      <p style="margin:0 0 8px 0; color:#374151;">A sua conta administrativa foi criada com sucesso.</p>
      <p style="margin:0; color:#374151;">Siga as boas práticas de segurança e utilize o painel para gerir a plataforma.</p>
    `;
    const html = this.renderEmail('Bem‑vindo à equipa administrativa', 'Conta administrativa criada.', details, 'Abrir painel', frontend, branding);
    await this.transporter.sendMail({ from: this.configService.get<string>('email.from'), to: email, subject: 'Bem‑vindo à equipa administrativa', html });
  }

  async sendNewAccessRequestNotification(
    adminEmail: string,
    adminName: string,
    request: AccountAccessRequest,
  ): Promise<void> {
    const branding = await this.getBranding();
    const frontend = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    const details = `
      <p style="margin:0 0 8px 0; color:#374151;">Olá ${adminName}, existe um novo pedido de acesso para revisão:</p>
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f9fafb; border:1px solid #e5e7eb; border-radius:8px;">
        <tr><td style="padding:12px 16px;">
          <p style="margin:0; color:#111827;"><strong>Tipo:</strong> ${request.request_type}</p>
          <p style="margin:4px 0 0 0; color:#111827;"><strong>Solicitado por:</strong> ${request.requested_by?.name} (${request.requested_by?.email})</p>
          ${request.reason ? `<p style="margin:4px 0 0 0; color:#111827;"><strong>Motivo:</strong> ${request.reason}</p>` : ''}
          <p style="margin:4px 0 0 0; color:#111827;"><strong>Data:</strong> ${request.created_at?.toLocaleDateString?.() || ''}</p>
        </td></tr>
      </table>
    `;
    const html = this.renderEmail('Novo pedido de acesso', 'Novo pedido de acesso para revisão.', details, 'Abrir painel', frontend, branding);
    await this.transporter.sendMail({ from: this.configService.get<string>('email.from'), to: adminEmail, subject: 'Novo pedido de acesso', html });
  }

  async sendAccessRequestReviewNotification(
    userEmail: string,
    userName: string,
    request: AccountAccessRequest,
  ): Promise<void> {
    const branding = await this.getBranding();
    const statusText = request.status === RequestStatus.APPROVED ? 'Aprovado' : 'Rejeitado';
    const details = `
      <p style="margin:0 0 8px 0; color:#374151;">Olá ${userName}, o seu pedido de acesso foi ${statusText.toLowerCase()}.</p>
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f9fafb; border:1px solid #e5e7eb; border-radius:8px;">
        <tr><td style="padding:12px 16px;">
          <p style="margin:0; color:#111827;"><strong>Tipo:</strong> ${request.request_type}</p>
          <p style="margin:4px 0 0 0; color:#111827;"><strong>Estado:</strong> ${statusText}</p>
          ${request.admin_notes ? `<p style="margin:4px 0 0 0; color:#111827;"><strong>Notas do administrador:</strong> ${request.admin_notes}</p>` : ''}
          ${request.rejection_reason ? `<p style="margin:4px 0 0 0; color:#111827;"><strong>Motivo da rejeição:</strong> ${request.rejection_reason}</p>` : ''}
        </td></tr>
      </table>
    `;
    const html = this.renderEmail(`Pedido de acesso ${statusText}`, `O seu pedido foi ${statusText.toLowerCase()}.`, details);
    await this.transporter.sendMail({ from: this.configService.get<string>('email.from'), to: userEmail, subject: `Pedido de acesso ${statusText}`, html });
  }

  async sendProviderInviteEmail(
    email: string,
    name: string,
    providerName: string,
    inviteToken: string,
    message?: string,
  ): Promise<void> {
    const branding = await this.getBranding();
    const frontend = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    const details = `
      <p style="margin:0 0 8px 0; color:#374151;">Olá ${name},</p>
      <p style="margin:0 0 8px 0; color:#374151;">Foi convidado para colaborar com <strong>${providerName}</strong>.</p>
      ${message ? `<p style="margin:0 0 8px 0; color:#374151;"><strong>Mensagem:</strong> ${message}</p>` : ''}
      <p style="margin:0 0 8px 0; color:#374151;">Token do convite: <strong>${inviteToken}</strong></p>
      <p style="margin:0; color:#374151;">O convite expira em 7 dias.</p>
    `;
    const html = this.renderEmail('Convite de colaboração', 'Recebeu um convite de colaboração.', details, 'Abrir site', frontend, branding);
    await this.transporter.sendMail({ from: this.configService.get<string>('email.from'), to: email, subject: `Convite para ${providerName}`, html });
  }

  async sendBookingCreatedEmail(
    email: string,
    booking: any,
    produto: any,
    provider?: any,
  ): Promise<void> {
    const branding = await this.getBranding();
    const frontend = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    const details = `
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f9fafb; border:1px solid #e5e7eb; border-radius:8px;">
        <tr><td style="padding:12px 16px;">
          <p style="margin:0 0 8px 0; color:#374151;">Detalhes da reserva</p>
          <p style="margin:0; color:#111827;"><strong>Código:</strong> ${booking?.booking_code || ''}</p>
          <p style="margin:4px 0 0 0; color:#111827;"><strong>Produto:</strong> ${produto?.name || 'N/D'}</p>
          ${provider?.company_name ? `<p style="margin:4px 0 0 0; color:#111827;"><strong>Provider:</strong> ${provider.company_name}</p>` : ''}
          <p style="margin:4px 0 0 0; color:#111827;"><strong>Data:</strong> ${booking?.booking_date || 'N/D'}</p>
          <p style="margin:4px 0 0 0; color:#111827;"><strong>Total:</strong> ${booking?.total_price ?? 'N/D'} ${booking?.currency || ''}</p>
        </td></tr>
      </table>
      <p style="margin:16px 0 0 0; color:#374151;">Obrigado por utilizar a nossa plataforma.</p>
    `;
    const html = this.renderEmail('Reserva criada', 'A sua reserva foi criada com sucesso.', details, 'Ver reserva', `${frontend}/bookings/${booking?.id || ''}`, branding);
    await this.transporter.sendMail({ from: this.configService.get<string>('email.from'), to: email, subject: 'Nova reserva criada', html });
  }

  async sendPaymentSuccessEmail(
    email: string,
    payment: any,
    booking?: any,
    produto?: any,
    provider?: any,
  ): Promise<void> {
    const branding = await this.getBranding();
    const frontend = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    const details = `
      <p style="margin:0 0 8px 0; color:#374151;">O seu pagamento foi concluído com sucesso.</p>
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f9fafb; border:1px solid #e5e7eb; border-radius:8px;">
        <tr><td style="padding:12px 16px;">
          ${booking?.booking_code ? `<p style=\"margin:0; color:#111827;\"><strong>Reserva:</strong> ${booking.booking_code}</p>` : ''}
          ${produto?.name ? `<p style=\"margin:4px 0 0 0; color:#111827;\"><strong>Produto:</strong> ${produto.name}</p>` : ''}
          <p style="margin:4px 0 0 0; color:#111827;"><strong>Método:</strong> ${payment?.payment_method || 'N/D'}</p>
          <p style="margin:4px 0 0 0; color:#111827;"><strong>Referência:</strong> ${payment?.reference || 'N/D'}</p>
          ${payment?.external_reference ? `<p style=\"margin:4px 0 0 0; color:#111827;\"><strong>ID da Transação:</strong> ${payment.external_reference}</p>` : ''}
          <p style="margin:4px 0 0 0; color:#111827;"><strong>Valor:</strong> ${payment?.amount ?? 'N/D'} MZN</p>
          ${provider?.company_name ? `<p style=\"margin:4px 0 0 0; color:#111827;\"><strong>Provider:</strong> ${provider.company_name}</p>` : ''}
        </td></tr>
      </table>
      <p style="margin:16px 0 0 0; color:#374151;">Obrigado por utilizar a nossa plataforma.</p>
    `;
    const html = this.renderEmail('Pagamento realizado', 'Pagamento concluído com sucesso.', details, 'Ver pagamento', `${frontend}/payments/${payment?.id || ''}`, branding);
    await this.transporter.sendMail({ from: this.configService.get<string>('email.from'), to: email, subject: 'Pagamento concluído com sucesso', html });
  }

  async sendReviewCreatedEmail(
    email: string,
    review: any,
    produto?: any,
    provider?: any,
  ): Promise<void> {
    const branding = await this.getBranding();
    const details = `
      <p style="margin:0 0 8px 0; color:#374151;">Foi registada uma nova avaliação.</p>
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f9fafb; border:1px solid #e5e7eb; border-radius:8px;">
        <tr><td style="padding:12px 16px;">
          ${produto?.name ? `<p style="margin:0; color:#111827;"><strong>Produto:</strong> ${produto.name}</p>` : ''}
          ${provider?.company_name ? `<p style="margin:4px 0 0 0; color:#111827;"><strong>Provider:</strong> ${provider.company_name}</p>` : ''}
          <p style="margin:4px 0 0 0; color:#111827;"><strong>Título:</strong> ${review?.title || 'N/D'}</p>
          <p style="margin:4px 0 0 0; color:#111827;"><strong>Comentário:</strong> ${review?.comment || 'N/D'}</p>
          <p style="margin:4px 0 0 0; color:#111827;"><strong>Avaliação:</strong> ${review?.rating ?? 'N/D'}</p>
        </td></tr>
      </table>
    `;
    const html = this.renderEmail('Nova avaliação registada', 'Uma avaliação foi submetida.', details);
    await this.transporter.sendMail({ from: this.configService.get<string>('email.from'), to: email, subject: 'Nova avaliação registada', html });
  }

  async sendBookingConfirmedEmail(
    email: string,
    booking: any,
    produto?: any,
    provider?: any,
  ): Promise<void> {
    const branding = await this.getBranding();
    const frontend = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    const details = `
      <p style="margin:0 0 8px 0; color:#374151;">A sua reserva foi confirmada.</p>
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f9fafb; border:1px solid #e5e7eb; border-radius:8px;">
        <tr><td style="padding:12px 16px;">
          ${booking?.booking_code ? `<p style=\"margin:0; color:#111827;\"><strong>Reserva:</strong> ${booking.booking_code}</p>` : ''}
          ${produto?.name ? `<p style=\"margin:4px 0 0 0; color:#111827;\"><strong>Produto:</strong> ${produto.name}</p>` : ''}
          ${provider?.company_name ? `<p style=\"margin:4px 0 0 0; color:#111827;\"><strong>Provider:</strong> ${provider.company_name}</p>` : ''}
          ${booking?.booking_date ? `<p style=\"margin:4px 0 0 0; color:#111827;\"><strong>Data:</strong> ${booking.booking_date}</p>` : ''}
          ${booking?.total_price !== undefined ? `<p style=\"margin:4px 0 0 0; color:#111827;\"><strong>Total:</strong> ${booking.total_price} ${booking?.currency || ''}</p>` : ''}
        </td></tr>
      </table>
      <p style="margin:16px 0 0 0; color:#374151;">Obrigado por utilizar a nossa plataforma.</p>
    `;
    const html = this.renderEmail('Reserva confirmada', 'A sua reserva foi confirmada.', details, 'Ver reserva', `${frontend}/bookings/${booking?.id || ''}`, branding);
    await this.transporter.sendMail({ from: this.configService.get<string>('email.from'), to: email, subject: 'Reserva confirmada', html });
  }

  async sendBookingCancelledEmail(
    email: string,
    booking: any,
    produto?: any,
    provider?: any,
  ): Promise<void> {
    const branding = await this.getBranding();
    const details = `
      <p style="margin:0 0 8px 0; color:#374151;">A sua reserva foi cancelada.</p>
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f9fafb; border:1px solid #e5e7eb; border-radius:8px;">
        <tr><td style="padding:12px 16px;">
          ${booking?.booking_code ? `<p style="margin:0; color:#111827;"><strong>Reserva:</strong> ${booking.booking_code}</p>` : ''}
          ${produto?.name ? `<p style="margin:4px 0 0 0; color:#111827;"><strong>Produto:</strong> ${produto.name}</p>` : ''}
          ${provider?.company_name ? `<p style="margin:4px 0 0 0; color:#111827;"><strong>Provider:</strong> ${provider.company_name}</p>` : ''}
          ${booking?.booking_date ? `<p style="margin:4px 0 0 0; color:#111827;"><strong>Data:</strong> ${booking.booking_date}</p>` : ''}
          ${booking?.cancellation_fee !== undefined ? `<p style="margin:4px 0 0 0; color:#111827;"><strong>Taxa de cancelamento:</strong> ${booking.cancellation_fee}</p>` : ''}
          ${booking?.cancellation_reason ? `<p style="margin:4px 0 0 0; color:#111827;"><strong>Motivo:</strong> ${booking.cancellation_reason}</p>` : ''}
        </td></tr>
      </table>
      <p style="margin:16px 0 0 0; color:#374151;">Se isto foi um engano, contacte o suporte.</p>
    `;
    const html = this.renderEmail('Reserva cancelada', 'A sua reserva foi cancelada.', details);
    await this.transporter.sendMail({ from: this.configService.get<string>('email.from'), to: email, subject: 'Reserva cancelada', html });
  }

  
}
