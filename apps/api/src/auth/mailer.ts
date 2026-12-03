import { Logger } from '@nestjs/common';
import type { Locale } from '@ubc/shared';
import { createTransport, type Transporter } from 'nodemailer';

/** Texts of the sign-in email; `{link}` is replaced by the sign-in URL */
const LOGIN_MAIL: Record<Locale, { subject: string; text: string }> = {
  en: {
    subject: 'Your sign-in link — Ultimate Boardgame Companion',
    text: 'Hello,\n\nOpen this link to sign in (valid 15 minutes, single use):\n{link}\n\nIf you did not ask for it, ignore this email.',
  },
  fr: {
    subject: 'Votre lien de connexion — Ultimate Boardgame Companion',
    text: 'Bonjour,\n\nOuvrez ce lien pour vous connecter (valable 15 minutes, une seule fois) :\n{link}\n\nSi vous n’avez rien demandé, ignorez cet e-mail.',
  },
  de: {
    subject: 'Dein Anmeldelink — Ultimate Boardgame Companion',
    text: 'Hallo,\n\nÖffne diesen Link, um dich anzumelden (15 Minuten gültig, nur einmal nutzbar):\n{link}\n\nFalls du ihn nicht angefordert hast, ignoriere diese E-Mail.',
  },
  es: {
    subject: 'Tu enlace de inicio de sesión — Ultimate Boardgame Companion',
    text: 'Hola:\n\nAbre este enlace para iniciar sesión (válido 15 minutos, un solo uso):\n{link}\n\nSi no lo has pedido, ignora este correo.',
  },
};

export const loginMail = (locale: Locale, link: string) => ({
  subject: LOGIN_MAIL[locale].subject,
  text: LOGIN_MAIL[locale].text.replace('{link}', link),
});

/** Injection token: sends the sign-in emails */
export abstract class Mailer {
  abstract sendLoginLink(to: string, link: string, locale: Locale): Promise<void>;
}

/** SMTP delivery (`SMTP_URL`, e.g. `smtps://user:pass@smtp.example.com`; sender `MAIL_FROM`) */
export class SmtpMailer extends Mailer {
  private readonly transport: Transporter;

  constructor(
    url: string,
    private readonly from: string,
  ) {
    super();
    this.transport = createTransport(url);
  }

  async sendLoginLink(to: string, link: string, locale: Locale) {
    await this.transport.sendMail({ from: this.from, to, ...loginMail(locale, link) });
  }
}

/** Development without SMTP: the link is written to the API log */
export class LogMailer extends Mailer {
  private readonly logger = new Logger('Mailer');

  async sendLoginLink(to: string, link: string) {
    this.logger.log(`Sign-in link for ${to}: ${link}`);
  }
}
