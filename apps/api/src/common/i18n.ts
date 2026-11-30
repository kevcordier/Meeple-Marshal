import {
  ArgumentsHost,
  Catch,
  createParamDecorator,
  ExceptionFilter,
  ExecutionContext,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { DEFAULT_LOCALE, isLocale, type Locale, negotiateLocale } from '@ubc/shared';
import type { Request, Response } from 'express';

/** Messages d'erreur de l'API. `{x}` est remplacé par le paramètre du même nom. */
const MESSAGES = {
  gameNotFound: {
    fr: 'Jeu inconnu : {slug}',
    en: 'Unknown game: {slug}',
    de: 'Unbekanntes Spiel: {slug}',
    es: 'Juego desconocido: {slug}',
  },
  unknownExpansions: {
    fr: 'Extension(s) inconnue(s) pour {slug} : {ids}',
    en: 'Unknown expansion(s) for {slug}: {ids}',
    de: 'Unbekannte Erweiterung(en) für {slug}: {ids}',
    es: 'Expansión(es) desconocida(s) para {slug}: {ids}',
  },
  playerCount: {
    fr: '{game} se joue de {min} à {max} joueurs',
    en: '{game} plays with {min} to {max} players',
    de: '{game} wird mit {min} bis {max} Personen gespielt',
    es: '{game} se juega de {min} a {max} jugadores',
  },
  noSetup: {
    fr: 'Pas de mise en place décrite pour {game}',
    en: 'No setup described for {game}',
    de: 'Für {game} ist kein Spielaufbau beschrieben',
    es: 'No hay preparación descrita para {game}',
  },
  poolTooSmall: {
    fr: 'Étape « {step} » : {wanted} élément(s) demandé(s) mais seulement {available} disponible(s) avec ces extensions',
    en: 'Step “{step}”: {wanted} item(s) requested but only {available} available with these expansions',
    de: 'Schritt „{step}“: {wanted} Element(e) benötigt, mit diesen Erweiterungen aber nur {available} verfügbar',
    es: 'Paso «{step}»: se piden {wanted} elemento(s) pero solo hay {available} disponible(s) con estas expansiones',
  },
  invalidChoice: {
    fr: 'Étape « {step} » : « {id} » ne fait pas partie des choix possibles avec ces extensions',
    en: 'Step “{step}”: “{id}” is not one of the available choices with these expansions',
    de: 'Schritt „{step}“: „{id}“ ist mit diesen Erweiterungen keine mögliche Auswahl',
    es: 'Paso «{step}»: «{id}» no es una de las opciones disponibles con estas expansiones',
  },
  duplicateChoice: {
    fr: 'Étape « {step} » : « {id} » est choisi plusieurs fois',
    en: 'Step “{step}”: “{id}” is chosen more than once',
    de: 'Schritt „{step}“: „{id}“ wurde mehrfach gewählt',
    es: 'Paso «{step}»: «{id}» está elegido más de una vez',
  },
  noScore: {
    fr: 'Pas de feuille de score pour {game}',
    en: 'No score sheet for {game}',
    de: 'Kein Wertungsblock für {game}',
    es: 'No hay hoja de puntuación para {game}',
  },
  noAutoma: {
    fr: "Pas d'automa pour {game}",
    en: 'No automa for {game}',
    de: 'Kein Automa für {game}',
    es: 'No hay automa para {game}',
  },
  duplicatePlayers: {
    fr: 'Deux joueurs portent le même nom : {name}',
    en: 'Two players have the same name: {name}',
    de: 'Zwei Personen haben denselben Namen: {name}',
    es: 'Dos jugadores tienen el mismo nombre: {name}',
  },
  playNotFound: {
    fr: 'Partie introuvable : {id}',
    en: 'Play not found: {id}',
    de: 'Partie nicht gefunden: {id}',
    es: 'Partida no encontrada: {id}',
  },
  bggUnreachable: {
    fr: 'BGG injoignable : {error}',
    en: 'BGG unreachable: {error}',
    de: 'BGG nicht erreichbar: {error}',
    es: 'BGG inaccesible: {error}',
  },
  bggForbidden: {
    fr: 'BGG refuse la requête : vérifiez BGG_API_TOKEN',
    en: 'BGG rejected the request: check BGG_API_TOKEN',
    de: 'BGG lehnt die Anfrage ab: BGG_API_TOKEN prüfen',
    es: 'BGG rechaza la solicitud: revise BGG_API_TOKEN',
  },
  bggStatus: {
    fr: 'BGG a répondu {status}',
    en: 'BGG responded {status}',
    de: 'BGG antwortete mit {status}',
    es: 'BGG respondió {status}',
  },
  bggTimeout: {
    fr: 'BGG met trop de temps à préparer la collection, réessayez dans un instant',
    en: 'BGG is taking too long to prepare the collection, please try again shortly',
    de: 'BGG braucht zu lange, um die Sammlung vorzubereiten – bitte gleich erneut versuchen',
    es: 'BGG tarda demasiado en preparar la colección, vuelva a intentarlo en un momento',
  },
  bggUnknownUser: {
    fr: 'Utilisateur BGG inconnu : {username}',
    en: 'Unknown BGG user: {username}',
    de: 'Unbekannter BGG-Benutzer: {username}',
    es: 'Usuario de BGG desconocido: {username}',
  },
  bggError: {
    fr: 'BGG : {error}',
    en: 'BGG: {error}',
    de: 'BGG: {error}',
    es: 'BGG: {error}',
  },
} satisfies Record<string, Record<Locale, string>>;

export type MessageKey = keyof typeof MESSAGES;
export type MessageParams = Record<string, string | number>;

export function translate(locale: Locale, key: MessageKey, params: MessageParams = {}): string {
  return MESSAGES[key][locale].replace(/\{(\w+)\}/g, (m, name: string) =>
    name in params ? String(params[name]) : m,
  );
}

/**
 * Erreur HTTP traduisible : le message par défaut est en anglais (logs, tests),
 * le filtre global le réécrit dans la langue de la requête.
 */
export class AppException extends HttpException {
  constructor(
    status: HttpStatus,
    readonly key: MessageKey,
    readonly params: MessageParams = {},
  ) {
    super(translate(DEFAULT_LOCALE, key, params), status);
  }
}

/** Langue de la requête : `?lang=` puis en-tête Accept-Language, sinon anglais. */
export function requestLocale(req: Request): Locale {
  const lang = req.query?.lang;
  if (isLocale(lang)) return lang;
  return negotiateLocale(typeof lang === 'string' ? lang : req.headers['accept-language']);
}

/** `@Lang() locale: Locale` dans un contrôleur. */
export const Lang = createParamDecorator((_: unknown, ctx: ExecutionContext): Locale =>
  requestLocale(ctx.switchToHttp().getRequest<Request>()),
);

@Catch(AppException)
export class AppExceptionFilter implements ExceptionFilter {
  catch(exception: AppException, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const res = http.getResponse<Response>();
    const status = exception.getStatus();
    res.status(status).json({
      statusCode: status,
      error: exception.key,
      message: translate(requestLocale(http.getRequest<Request>()), exception.key, exception.params),
    });
  }
}
