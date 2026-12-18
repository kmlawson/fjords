"""Architectural studies. Run via buildings.py after preparing the OSM export.
Heights, roof slopes and finishes are visual estimates, in metres and sRGB.
The catalogue records source way IDs so replacement never relies on proximity.
"""
styles={}
def group(ids,kind,wall,roof,height,rise,levels):
    for i in ids:
        assert i not in styles
        styles[i]=(kind,wall,roof,height,rise,levels)

# Lysebotn. DNT accommodation wings flank the covered central walkway.
group([563275220],'lodge','d99a33','825d51',6.3,2.8,2)
group([563275215,563275216,563275217,563275218,563275219],'wing','c99040','996957',3,2.2,1)
group([563275211],'wing','bb7341','96604c',3.3,2.4,1)
group([563275223,617246980],'store','a43d30','51494a',4.9,2.4,1)
group([617246979,617246977,1016055488],'shed','9d4035','594f4c',4.2,2.1,1)
group([563275209],'office','cfbb98','5c5450',6.5,3,2)
group([563275210],'shed','973f34','714b43',5.7,2.6,1)
group([563275198],'store','963e32','544544',3.2,1.8,1)
group([563275201,563275202,617246926],'inn','f2e9d7','45464b',5.6,2.8,2)
group([557704223],'chapel','705445','393735',4.5,5.4,1)
group([617246870,617246872],'community','ad7e55','4c4843',5,3.2,1)
group([640525877,640525865,295026718],'works','847d72','54545a',7,1.9,1)
group([843647565],'plant','9f9890','686863',6,0,1)
group([244225137],'lookout','85654e','736c61',5.1,0,1)

# Lauvvik landing, shore buildings and Bakernes Paradis.
group([192639817,862467199],'shelter','e7e2cd','454747',2.75,1.5,1)
group([192639814,732154556,975999112],'inn','ede8da','434448',5.2,2.9,2)
group([975999113,975999111,1016063950,1016063586,1016063585],'cottage','943e36','504940',3,1.9,1)
group([1016065667],'store','914439','59473f',4,3.6,1)
group([1016063944,192639820,1016065174],'shed','923b32','494646',3.2,1.8,1)
# Oanes passenger shelter and farms along the landing road.
group([268378563,751031509],'shelter','e2dfcf','545557',2.8,1.35,1)
group([751033313,751033317,967888724,967898201],'barn','94382e','685652',5.2,3.7,1)
group([751033314,751033315,967888826,967889062,967888974,751033323],'inn','e7e3d7','563e39',5.2,2.6,2)
group([751031507,751031508,967898199],'shed','984131','4a4441',3.2,1.8,1)

# Jørpeland teaching blocks, sports halls and civic buildings.
group([735073617],'fjelltun','ccb38e','616566',10.8,0,3)
group([735073615,967892129,967892148,967892149],'school','bfaa80','746155',6.8,2.8,2)
group([585670744,761872818,761872821,761872813,967892125],'classroom','c7b89e','555758',6.5,0,2)
group([1259649739],'arena','a65e32','424b50',12.2,0,1)
group([548193897],'hall','9b7558','727477',9,1.9,1)
group([147742650],'church','a7a49b','636464',7.1,3.6,1)
group([147737806],'mission','d9d4c9','52453e',4.7,2.8,1)
group([147734147],'council','905447','514e4a',7.3,0,2)
group([147733300,147734146],'community','a3634e','635954',6.7,1.8,2)
group([147411954],'hotel','f4ebdf','41424a',8.9,3.7,3)
group([66979516],'shelter','e7dfd3','4c5252',3.5,1.9,1)
group([778111520,504457967],'plant','946958','646059',7,2.6,1)
group([735073631,585652229,967891255,735073625,735073627,967891239,967891240,967891238,967896679,147455506],'steel','757978','565a5d',10.8,2.4,1)
group([967898099,515347440,147411958],'retail','b5afa4','888889',7,0,1)
