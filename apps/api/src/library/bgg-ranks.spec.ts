import { describe, expect, it } from 'vitest';
import { csvFields, topRankedIds } from './bgg-ranks.js';

describe('csvFields', () => {
  it('splits plain and quoted fields', () => {
    expect(csvFields('1,"Brass: Birmingham, deluxe","say ""hi""",2018')).toEqual([
      '1',
      'Brass: Birmingham, deluxe',
      'say "hi"',
      '2018',
    ]);
  });
});

describe('topRankedIds', () => {
  const csv = [
    'id,name,yearpublished,rank,bayesaverage,average,usersrated,is_expansion',
    '174430,Gloomhaven,2017,3,8.3,8.6,60000,0',
    '224517,"Brass: Birmingham",2018,1,8.4,8.6,50000,0',
    '999,"Some, expansion",2020,0,0,8,100,1',
    '161936,"Pandemic Legacy: Season 1",2015,2,8.3,8.5,50000,0',
    '5,Unranked,2000,0,0,6,10,0',
    '',
  ].join('\r\n');

  it('keeps ranked base games, best first, up to the count', () => {
    expect(topRankedIds(csv, 2)).toEqual([224517, 161936]);
    expect(topRankedIds(csv, 100)).toEqual([224517, 161936, 174430]);
  });

  it('refuses a file without the needed columns', () => {
    expect(() => topRankedIds('id,name\n1,A', 10)).toThrow(/rank/);
    expect(() => topRankedIds('', 10)).toThrow(/Empty/);
  });
});
