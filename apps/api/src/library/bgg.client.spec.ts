import { HttpStatus } from '@nestjs/common';
import { AppException } from '../common/i18n.js';
import { BggClient, bggDescription, decodeEntities, THING_BATCH } from './bgg.client.js';

const xml = `<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<items totalitems="3">
  <item objecttype="thing" objectid="230802" subtype="boardgame">
    <name sortindex="1">Azul</name>
    <yearpublished>2017</yearpublished>
    <thumbnail>https://example.org/azul.jpg</thumbnail>
    <stats minplayers="2" maxplayers="4" minplaytime="30" maxplaytime="45" playingtime="45">
      <rating value="8.5"><average value="7.7"/>
        <ranks>
          <rank type="subtype" id="1" name="boardgame" friendlyname="Board Game Rank" value="64" bayesaverage="7.5"/>
          <rank type="family" id="5499" name="familygames" friendlyname="Family Game Rank" value="5" bayesaverage="7.5"/>
        </ranks>
      </rating>
    </stats>
  </item>
  <item objecttype="thing" objectid="1" subtype="boardgame">
    <name sortindex="1">1830</name>
    <stats minplayers="3" maxplayers="6" playingtime="0">
      <rating value="N/A">
        <ranks><rank type="subtype" id="1" name="boardgame" friendlyname="Board Game Rank" value="Not Ranked"/></ranks>
      </rating>
    </stats>
  </item>
  <item objecttype="thing" objectid="191189" subtype="boardgame">
    <name sortindex="1">Aeon&#039;s End: Air, Land, &amp; Sea</name>
  </item>
</items>`;

describe('BggClient.parse', () => {
  const client = new BggClient();

  it('reads the collection items', () => {
    const items = client.parse(xml, 'game', 'kevin');
    expect(items[0]).toMatchObject({
      bggId: 230802,
      name: 'Azul',
      year: 2017,
      minPlayers: 2,
      maxPlayers: 4,
      playingTime: 45,
      minPlayTime: 30,
      maxPlayTime: 45,
      // The overall rank, not a family rank
      rank: 64,
    });
    // The user's own rating is not imported
    expect(items[0]).not.toHaveProperty('userRating');
    expect(items[1]).toMatchObject({ name: '1830', playingTime: undefined, rank: undefined });
    // BGG leaves numeric HTML entities in names (BLK-015)
    expect(items[2].name).toBe("Aeon's End: Air, Land, & Sea");
  });

  it('reports an unknown user', () => {
    const err = '<errors><error><message>Invalid username specified</message></error></errors>';
    // Assert on the message key, not the text: the text depends on the request locale
    expect(() => client.parse(err, 'game', 'nobody')).toThrow(
      expect.objectContaining({ key: 'bggUnknownUser', params: { username: 'nobody' } }),
    );
    try {
      client.parse(err, 'game', 'nobody');
    } catch (e) {
      expect(e).toBeInstanceOf(AppException);
      expect((e as AppException).getStatus()).toBe(HttpStatus.NOT_FOUND);
    }
  });
});

const things = (ids: number[]) => `<?xml version="1.0" encoding="utf-8"?>
<items>${ids
  .map(
    (id) => `
  <item type="boardgame" id="${id}">
    <name type="primary" sortindex="1" value="Game ${id}" />
    <link type="boardgamecategory" id="1009" value="Abstract Strategy" />
    <link type="boardgamemechanic" id="2004" value="Set Collection" />
    <link type="boardgamemechanic" id="2041" value="Open Drafting" />
    <link type="boardgamefamily" id="56419" value="Theme: Art" />
    <link type="boardgamefamily" id="50251" value="Game: Aeon&amp;#039;s End" />
    <statistics page="1"><ratings><averageweight value="${id === 1 ? '0' : '1.7747'}" /></ratings></statistics>
  </item>`,
  )
  .join('')}
</items>`;

describe('BggClient.parseThings', () => {
  it('reads the complexity, tags and mechanics', () => {
    const details = new BggClient().parseThings(things([230802, 1]));
    expect(details.get(230802)).toMatchObject({
      // BGG weight 1.77 → light
      weight: 'light',
      // Abstract Strategy (category), Set Collection and Open Drafting (mechanics); "Theme: Art" has no tag
      tags: ['abstract', 'set-collection', 'drafting'],
      mechanics: [
        { id: 2004, name: 'Set Collection' },
        { id: 2041, name: 'Open Drafting' },
      ],
    });
    // Weight 0 means nobody voted
    expect(details.get(1)?.weight).toBeUndefined();
    expect(details.get(1)?.bgg.averageWeight).toBeUndefined();
    expect(details.get(230802)?.bgg).toMatchObject({
      averageWeight: 1.77,
      categories: [{ id: 1009, name: 'Abstract Strategy' }],
      families: [
        { id: 56419, name: 'Theme: Art' },
        { id: 50251, name: "Game: Aeon's End" },
      ],
    });
  });
});

const thing = `<?xml version="1.0" encoding="utf-8"?>
<items>
  <item type="boardgame" id="230802">
    <thumbnail>
      https://example.org/azul.jpg
    </thumbnail>
    <name type="alternate" sortindex="1" value="Азул" />
    <name type="primary" sortindex="1" value="Azul &amp;#039;Deluxe&amp;#039;" />
    <yearpublished value="2017" />
    <minplayers value="2" />
    <maxplayers value="4" />
    <playingtime value="45" />
    <minplaytime value="30" />
    <maxplaytime value="45" />
    <image>https://example.org/azul-full.jpg</image>
    <description>Tiles &amp;mdash; from Portugal.&amp;#10;&amp;#10;&amp;#10;&amp;#10;Draft them &amp;amp; score.&amp;#10;</description>
    <minage value="8" />
    <link type="boardgamemechanic" id="2004" value="Set Collection" />
    <link type="boardgamedesigner" id="6650" value="Michael Kiesling" />
    <link type="boardgameartist" id="1" value="Chris Quilliams" />
    <link type="boardgamepublisher" id="2" value="Plan B Games" />
    <link type="boardgamepublisher" id="3" value="Next Move Games" />
    <statistics page="1"><ratings>
      <usersrated value="120345" />
      <average value="7.73456" />
      <bayesaverage value="7.61234" />
      <ranks>
        <rank type="subtype" id="1" name="boardgame" friendlyname="Board Game Rank" value="64" />
        <rank type="family" id="5499" name="familygames" friendlyname="Family Game Rank" value="5" />
      </ranks>
      <averageweight value="1.7747" />
    </ratings></statistics>
  </item>
</items>`;

describe('BggClient.parseItem', () => {
  const client = new BggClient();

  it('reads a game with its details', () => {
    expect(client.parseItem(thing, 230802)).toEqual({
      bggId: 230802,
      kind: 'game',
      source: 'bgg',
      // The primary name, entities decoded
      name: "Azul 'Deluxe'",
      year: 2017,
      minPlayers: 2,
      maxPlayers: 4,
      playingTime: 45,
      minPlayTime: 30,
      maxPlayTime: 45,
      rank: 64,
      thumbnail: 'https://example.org/azul.jpg',
      weight: 'light',
      tags: ['set-collection'],
      mechanics: [{ id: 2004, name: 'Set Collection' }],
      bgg: {
        // Entities decoded, extra blank lines collapsed
        description: 'Tiles \u2014 from Portugal.\n\nDraft them & score.',
        image: 'https://example.org/azul-full.jpg',
        minAge: 8,
        alternateNames: ['Азул'],
        designers: ['Michael Kiesling'],
        artists: ['Chris Quilliams'],
        publishers: ['Plan B Games', 'Next Move Games'],
        categories: [],
        families: [],
        averageRating: 7.73,
        bayesAverage: 7.61,
        ratingsCount: 120345,
        averageWeight: 1.77,
      },
    });
  });

  it('reads the BGG ids of the base games of an expansion only', () => {
    const xml = `<items>
      <item type="boardgame" id="1"><name type="primary" value="Base" />
        <link type="boardgameexpansion" id="11" value="Ext" />
      </item>
      <item type="boardgameexpansion" id="11"><name type="primary" value="Ext" />
        <link type="boardgameexpansion" id="1" value="Base" inbound="true" />
        <link type="boardgameexpansion" id="2" value="Base 2" inbound="true" />
        <link type="boardgameexpansion" id="12" value="Other expansion" />
      </item>
    </items>`;
    expect(client.parseItem(xml, 11)?.baseGameIds).toEqual([1, 2]);
    expect(client.parseItem(xml, 1)).not.toHaveProperty('baseGameIds');
    expect(client.parseThings(xml).get(11)?.baseGameIds).toEqual([1, 2]);
  });

  it('reads the re-edition links: inbound ones are the games it reimplements', () => {
    // As BGG returns Brass: Birmingham (224517): it reimplements Lancashire, Pittsburgh reimplements it
    const xml = `<items>
      <item type="boardgame" id="224517"><name type="primary" value="Brass: Birmingham" />
        <link type="boardgameimplementation" id="452264" value="Brass: Pittsburgh" />
        <link type="boardgameimplementation" id="28720" value="Brass: Lancashire" inbound="true" />
        <link type="boardgameintegration" id="5" value="Other" />
      </item>
      <item type="boardgame" id="1"><name type="primary" value="Alone" /></item>
    </items>`;
    expect(client.parseItem(xml, 224517)?.implementations).toEqual({ reimplements: [28720], reimplementedBy: [452264] });
    expect(client.parseItem(xml, 1)).not.toHaveProperty('implementations');
    expect(client.parseThings(xml).get(224517)?.implementations).toEqual({ reimplements: [28720], reimplementedBy: [452264] });
  });

  it('reads an expansion with a single name', () => {
    const xml = '<items><item type="boardgameexpansion" id="7"><name type="primary" value="Ext" /></item></items>';
    expect(client.parseItem(xml, 7)).toMatchObject({
      bggId: 7,
      kind: 'expansion',
      name: 'Ext',
      tags: [],
      bgg: { alternateNames: [], designers: [], description: undefined, averageRating: undefined },
    });
  });

  it('returns undefined for an unknown id or another kind of thing', () => {
    expect(client.parseItem('<items termsofuse="x"></items>', 230802)).toBeUndefined();
    expect(client.parseItem('<items><item type="videogame" id="5"></item></items>', 5)).toBeUndefined();
  });
});

describe('BggClient.fetchThings', () => {
  afterEach(() => vi.unstubAllGlobals());

  it(`asks BGG for at most ${THING_BATCH} ids per request`, async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      urls.push(url);
      const ids = new URL(url).searchParams.get('id')!.split(',').map(Number);
      return new Response(things(ids), { status: 200 });
    });
    const client = new BggClient();
    client.pauseMs = 0;
    const ids = Array.from({ length: 45 }, (_, i) => i + 100);
    const details = await client.fetchThings(ids);
    expect(urls).toHaveLength(3);
    expect(urls.map((u) => new URL(u).searchParams.get('id')!.split(',').length)).toEqual([20, 20, 5]);
    expect([...details.keys()]).toEqual(ids);
  });

  it('sends the requests of concurrent syncs one at a time, even when one fails', async () => {
    let running = 0;
    let most = 0;
    vi.stubGlobal('fetch', async (url: string) => {
      most = Math.max(most, ++running);
      await new Promise((r) => setTimeout(r, 5));
      running--;
      const ids = new URL(url).searchParams.get('id')!.split(',').map(Number);
      return ids[0] === 999 ? new Response('', { status: 500 }) : new Response(things(ids), { status: 200 });
    });
    const client = new BggClient();
    client.pauseMs = 0;
    const [a, b, c] = await Promise.allSettled([client.fetchThings([1, 2]), client.fetchThings([999]), client.fetchThings([3])]);
    expect(most).toBe(1);
    expect([a.status, b.status, c.status]).toEqual(['fulfilled', 'rejected', 'fulfilled']);
  });
});

describe('BggClient.fetchCollection', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fetches the full data of the games and of the expansions', async () => {
    const collection = (id: number, subtype: string) =>
      `<items><item objecttype="thing" objectid="${id}" subtype="${subtype}"><name>N${id}</name></item></items>`;
    const thingIds: number[][] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      const u = new URL(url);
      if (u.pathname.endsWith('/collection')) {
        const expansions = u.searchParams.get('subtype') === 'boardgameexpansion';
        return new Response(expansions ? collection(8, 'boardgameexpansion') : collection(5, 'boardgame'));
      }
      const ids = u.searchParams.get('id')!.split(',').map(Number);
      thingIds.push(ids);
      return new Response(things(ids));
    });
    const client = new BggClient();
    client.pauseMs = 0;
    const items = await client.fetchCollection('kevin');
    expect(thingIds).toEqual([[5, 8]]);
    expect(items).toEqual([
      expect.objectContaining({ bggId: 5, kind: 'game', weight: 'light', bgg: expect.objectContaining({ averageWeight: 1.77 }) }),
      expect.objectContaining({ bggId: 8, kind: 'expansion', tags: expect.any(Array), bgg: expect.any(Object) }),
    ]);
  });
});

describe('BggClient.fetchItemXml', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('asks BGG for one board game or expansion with its statistics', async () => {
    let url = '';
    vi.stubGlobal('fetch', async (u: string) => {
      url = u;
      return new Response(thing, { status: 200 });
    });
    expect(await new BggClient().fetchItemXml(230802)).toBe(thing);
    const params = new URL(url).searchParams;
    expect([params.get('id'), params.get('type'), params.get('stats')]).toEqual([
      '230802',
      'boardgame,boardgameexpansion',
      '1',
    ]);
  });
});

describe('bggDescription', () => {
  it('turns a BGG description into plain text', () => {
    expect(bggDescription('A&#10;&#10;&#10;B &ndash; C&#10;')).toBe('A\n\nB \u2013 C');
    expect(bggDescription('  ')).toBeUndefined();
    expect(bggDescription(undefined)).toBeUndefined();
  });
});

describe('decodeEntities', () => {
  it('decodes numeric and named HTML entities, keeps unknown ones and plain text', () => {
    expect(decodeEntities('Aeon&#039;s End')).toBe("Aeon's End");
    expect(decodeEntities('Caf&#xE9; &amp; Co &quot;Deluxe&quot;')).toBe('Café & Co "Deluxe"');
    expect(decodeEntities('Fish &chips; & more')).toBe('Fish &chips; & more');
    expect(decodeEntities('1830: Railways')).toBe('1830: Railways');
  });
});
