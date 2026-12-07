import {
  ArgumentsHost,
  Catch,
  createParamDecorator,
  ExceptionFilter,
  ExecutionContext,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { DEFAULT_LOCALE, isLocale, type Locale, negotiateLocale } from '@meeple-marshal/shared';
import type { Request, Response } from 'express';

/** API error messages. `{x}` is replaced by the parameter of the same name. */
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
  difficultyOutOfRange: {
    fr: 'Aucune mise en place trouvée avec une difficulté totale entre {min} et {max}',
    en: 'No setup found with a total difficulty between {min} and {max}',
    de: 'Kein Spielaufbau mit einer Gesamtschwierigkeit zwischen {min} und {max} gefunden',
    es: 'No se encontró ninguna preparación con una dificultad total entre {min} y {max}',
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
  bggItemNotFound: {
    fr: 'Jeu BGG inconnu : {bggId}',
    en: 'Unknown BGG game: {bggId}',
    de: 'Unbekanntes BGG-Spiel: {bggId}',
    es: 'Juego de BGG desconocido: {bggId}',
  },
  playNotFound: {
    fr: 'Partie introuvable : {id}',
    en: 'Play not found: {id}',
    de: 'Partie nicht gefunden: {id}',
    es: 'Partida no encontrada: {id}',
  },
  bggImportNotFound: {
    fr: 'Import BGG inconnu ou expiré : {id}',
    en: 'Unknown or expired BGG import: {id}',
    de: 'Unbekannter oder abgelaufener BGG-Import: {id}',
    es: 'Importación de BGG desconocida o caducada: {id}',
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
  bggSyncTooSoon: {
    fr: 'Collection BGG synchronisée récemment, réessayez dans {minutes} min',
    en: 'BGG collection synced recently, try again in {minutes} min',
    de: 'BGG-Sammlung wurde gerade synchronisiert, in {minutes} Min. erneut versuchen',
    es: 'Colección de BGG sincronizada hace poco, vuelva a intentarlo en {minutes} min',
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
  unauthenticated: {
    fr: 'Connectez-vous pour continuer',
    en: 'Sign in to continue',
    de: 'Melde dich an, um fortzufahren',
    es: 'Inicia sesión para continuar',
  },
  adminOnly: {
    fr: 'Réservé aux administrateurs',
    en: 'Administrators only',
    de: 'Nur für Administratoren',
    es: 'Solo para administradores',
  },
  relationSelf: {
    fr: 'Un jeu ne peut pas être lié à lui-même',
    en: 'A game cannot be related to itself',
    de: 'Ein Spiel kann nicht mit sich selbst verknüpft werden',
    es: 'Un juego no puede relacionarse consigo mismo',
  },
  relationExpansion: {
    fr: "Ces deux jeux sont déjà liés comme jeu de base et extension",
    en: 'These two games are already linked as base game and expansion',
    de: 'Diese beiden Spiele sind bereits als Grundspiel und Erweiterung verknüpft',
    es: 'Estos dos juegos ya están vinculados como juego base y expansión',
  },
  ownerClaimed: {
    fr: 'Le pseudo BGG {username} est lié à un compte : connectez-vous à ce compte pour accéder à ses données',
    en: 'The BGG username {username} is linked to an account: sign in to that account to reach its data',
    de: 'Der BGG-Name {username} ist mit einem Konto verknüpft: melde dich bei diesem Konto an, um auf seine Daten zuzugreifen',
    es: 'El usuario de BGG {username} está vinculado a una cuenta: inicia sesión en esa cuenta para acceder a sus datos',
  },
  bggUsernameTaken: {
    fr: 'Le pseudo BGG {username} est déjà lié à un autre compte',
    en: 'The BGG username {username} is already linked to another account',
    de: 'Der BGG-Name {username} ist bereits mit einem anderen Konto verknüpft',
    es: 'El usuario de BGG {username} ya está vinculado a otra cuenta',
  },
  invalidLoginLink: {
    fr: 'Lien de connexion invalide ou expiré : demandez-en un nouveau',
    en: 'Invalid or expired sign-in link: ask for a new one',
    de: 'Ungültiger oder abgelaufener Anmeldelink: fordere einen neuen an',
    es: 'Enlace de inicio de sesión no válido o caducado: pide uno nuevo',
  },
  noBggUsername: {
    fr: 'Aucun pseudo BGG lié au compte : ajoutez-le dans votre compte',
    en: 'No BGG username linked to the account: add it in your account',
    de: 'Kein BGG-Name mit dem Konto verknüpft: füge ihn in deinem Konto hinzu',
    es: 'No hay usuario de BGG vinculado a la cuenta: añádelo en tu cuenta',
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
 * Translatable HTTP error: the default message is in English (logs, tests),
 * the global filter rewrites it in the language of the request.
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

/** Language of the request: `?lang=`, then the Accept-Language header, else English. */
export function requestLocale(req: Request): Locale {
  const lang = req.query?.lang;
  if (isLocale(lang)) return lang;
  return negotiateLocale(typeof lang === 'string' ? lang : req.headers['accept-language']);
}

/** `@Lang() locale: Locale` in a controller. */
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
