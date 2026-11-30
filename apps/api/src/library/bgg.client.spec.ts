import { HttpStatus } from '@nestjs/common';
import { AppException } from '../common/i18n.js';
import { BggClient } from './bgg.client.js';

const xml = `<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<items totalitems="2">
  <item objecttype="thing" objectid="230802" subtype="boardgame">
    <name sortindex="1">Azul</name>
    <yearpublished>2017</yearpublished>
    <thumbnail>https://example.org/azul.jpg</thumbnail>
    <stats minplayers="2" maxplayers="4" playingtime="45"/>
  </item>
  <item objecttype="thing" objectid="1" subtype="boardgame">
    <name sortindex="1">1830</name>
    <stats minplayers="3" maxplayers="6" playingtime="0"/>
  </item>
</items>`;

describe('BggClient.parse', () => {
  const client = new BggClient();

  it('reads the collection items', () => {
    const items = client.parse(xml, 'game', 'kevin');
    expect(items[0]).toMatchObject({ bggId: 230802, name: 'Azul', year: 2017, minPlayers: 2, maxPlayers: 4, playingTime: 45 });
    expect(items[1]).toMatchObject({ name: '1830', playingTime: undefined });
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
