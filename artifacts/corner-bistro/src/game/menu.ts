// Every dish: level, id, equipment and what goes in, then its name and how it feels.
//
//   3 bread oven dough+flour1 | Crusty bread | cold? hot? savoury? hands
//
// "P7" is the prize of level 7's puzzle. "0 -dough" is a part nobody orders on its own.
// The words at the end are for riddles: how it is served, tastes and is eaten, with "?"
// where it could go either way. Nothing takes more than four steps of cooking or
// assembling, which the tests check. The regulars' secret dishes are in content.ts.
export const MENU = `
# coffee
1 espresso coffee bean3 | Espresso | drink hot
1 cappuccino board espresso+milk2 | Cappuccino | drink hot sweet?
2 mocha board espresso+milk1+sweet4 | Mocha | drink hot sweet
2 hotchoc coffee sweet4+milk1 | Hot chocolate | drink hot sweet
2 milktea board tea3+milk1 | Milk tea | drink hot sweet? savoury?
3 double coffee bean5 | Double espresso | drink hot sweet? savoury?
3 flatwhite board double+milk1 | Flat white | drink hot sweet? savoury?
4 decaf coffee bean4 | Decaf coffee | drink hot sweet? savoury?
4 lemontea board tea3+fruit3 | Lemon tea | drink hot sweet? savoury?
5 decafcapp board decaf+milk2 | Decaf cappuccino | drink hot sweet? savoury?
5 matchalatte board tea6+milk1 | Matcha latte | drink hot sweet? savoury?
6 xlcoffee coffee bean6 | XL coffee | drink hot sweet? savoury?
8 icedmocha board espresso+milk1+sweet4+ice2 | Iced mocha | drink cold sweet
11 vanillamilktea board tea3+milk1+syr1 | Vanilla milk tea | drink hot sweet
12 xlcapp board xlcoffee+milk2 | XL cappuccino | drink hot sweet? savoury?
14 marshchoc board hotchoc+marsh | Marshmallow hot chocolate | drink hot sweet spoon?
15 decafmocha board decaf+milk1+sweet4 | Decaf mocha | drink hot sweet
16 affogato board vanilla+espresso | Affogato | drink? hot? cold? sweet spoon
17 chocaffogato board chocice+espresso | Chocolate affogato | drink? hot? cold? sweet spoon
18 minttea board tea3+green2 | Mint tea | drink hot sweet? savoury?
24 icedchoc board hotchoc+ice2 | Iced chocolate | drink cold sweet
25 creamchoc board hotchoc+cream | Hot chocolate with cream | drink hot sweet spoon?
26 gingertea board tea3+spice2 | Ginger tea | drink hot sweet? savoury?
27 icedmatcha board tea6+milk1+ice2 | Iced matcha latte | drink cold sweet? savoury?
28 iceddouble board double+ice2 | Iced double espresso | drink cold sweet? savoury?
28 icedtea board tea3+fruit3+ice2 | Iced lemon tea | drink cold sweet?
29 icedmilktea board tea3+milk1+ice2 | Iced milk tea | drink cold sweet? savoury?
29 vienna board espresso+cream | Vienna coffee | drink hot sweet? savoury? spoon?
30 frappe blender espresso+milk1+ice3 | Coffee frappé | drink cold sweet? savoury? spoon?
30 gingerlatte board espresso+milk1+spice2 | Ginger latte | drink hot sweet? savoury?
31 xlmocha board xlcoffee+milk1+sweet4 | XL mocha | drink hot sweet
32 coffeetray board espresso+cappuccino+icedcoffee | Coffee tasting tray | drink? hot? cold? sweet? savoury?
33 vanillafrappe blender espresso+milk1+ice3+syr1 | Vanilla frappé | drink cold sweet spoon?
34 spicedlatte board espresso+milk1+spice4 | Spiced latte | drink hot sweet? savoury?
35 caramelfrappe blender espresso+milk1+ice3+syr2 | Caramel frappé | drink cold sweet spoon?
36 caramelmilktea board tea3+milk1+syr2 | Caramel milk tea | drink hot sweet
36 hazelmocha board espresso+milk1+sweet4+syr3 | Hazelnut mocha | drink hot sweet
37 mochafrappe blender espresso+milk1+ice3+sweet4 | Mocha frappé | drink cold sweet spoon?
38 caramelcream board espresso+milk1+syr2+cream | Caramel cream latte | drink hot sweet spoon?
39 orangemocha board espresso+milk1+sweet4+trop2 | Orange mocha | drink hot sweet
39 hazelchoc board hotchoc+syr3 | Hazelnut hot chocolate | drink hot sweet
40 hazelfrappe blender espresso+milk1+ice3+syr3 | Hazelnut frappé | drink cold sweet spoon?
41 mintmocha board espresso+milk1+sweet4+syr4 | Peppermint mocha | drink hot sweet
42 minthotchoc board hotchoc+syr4 | Peppermint hot chocolate | drink hot sweet
43 mintfrappe blender espresso+ice3+sweet4+syr4 | Peppermint mocha frappé | drink cold sweet spoon?
44 honeylatte board espresso+milk1+nut4 | Honey latte | drink hot sweet
47 coconutlatte blender espresso+milk1+ice3+trop4 | Iced coconut latte | drink cold sweet? savoury?
49 almondlatte blender espresso+milk1+nut1 | Almond latte | drink hot sweet? savoury?
50 pistlatte blender espresso+milk1+pist | Pistachio latte | drink hot sweet? savoury?
57 hightea board tea4+scones+strawberrytart | High tea | hot? cold? sweet? savoury? hands?
# juice
4 applejuice blender apple | Apple juice | drink cold sweet
4 orangejuice blender trop2 | Orange juice | drink cold sweet
4 lemonade blender fruit3+sweet1 | Lemonade | drink cold sweet
5 smoothie blender fruit2+yogurt | Strawberry smoothie | drink cold sweet spoon?
5 milkshake blender fruit4+milk2 | Banana milkshake | drink cold sweet spoon?
6 strawbananasmoothie blender fruit2+fruit4+milk1 | Strawberry banana smoothie | drink cold sweet spoon?
6 chocshake blender sweet4+milk2 | Chocolate milkshake | drink cold sweet spoon?
7 cherrylemonade blender fruit1+fruit3+sweet1 | Cherry lemonade | drink cold sweet
7 bluebsmoothie blender blueb+yogurt | Blueberry smoothie | drink cold sweet spoon?
8 carrotjuice blender root3 | Carrot juice | drink cold sweet? savoury?
8 vanillashake blender syr1+milk2 | Vanilla milkshake | drink cold sweet spoon?
9 tomatojuice blender salad4 | Tomato juice | drink cold savoury
9 appleginger blender apple+spice2 | Apple and ginger juice | drink cold hot? sweet
10 pearjuice blender pear | Pear juice | drink cold sweet
11 cherryvanilla blender fruit1+syr1+yogurt | Cherry vanilla smoothie | drink cold sweet spoon?
11 peachicedtea board tea3+peach+ice2 | Peach iced tea | drink cold sweet
12 carrotorange blender root3+trop2 | Carrot and orange juice | drink cold sweet
12 berryshake blender fruit2+milk2 | Strawberry milkshake | drink cold sweet spoon?
13 orangeberry blender trop2+fruit2 | Orange and strawberry juice | drink cold sweet
13 oatsmoothie blender oats+fruit4+milk1 | Oat and banana smoothie | drink cold sweet spoon?
14 grapejuice blender grape | Grape juice | drink cold sweet
14 beetapple blender beet+apple | Beetroot and apple juice | drink cold sweet? savoury?
15 celeryjuice blender celery+apple | Celery and apple juice | drink cold sweet? savoury?
P15 berryblast blender blueb+raspb+fruit2+yogurt | Berry blast smoothie | drink cold sweet spoon?
16 icecreamfloat board vanilla+lemonade | Ice cream float | drink cold sweet spoon?
17 melonmint blender melon+green2 | Watermelon and mint cooler | drink cold sweet
18 raspsmoothie blender raspb+yogurt+sweet1 | Raspberry smoothie | drink cold sweet spoon?
18 greensmoothie blender green3+fruit4+apple | Green smoothie | drink cold sweet? savoury? spoon?
19 chocbananashake blender sweet4+fruit4+milk2 | Chocolate banana milkshake | drink cold sweet spoon?
19 greenjuice blender kale+salad3+apple | Kale and cucumber juice | drink cold sweet? savoury?
20 fruitpunch board applejuice+trop2+fruit1 | Fruit punch | drink cold sweet
21 melonjuice blender melon | Watermelon juice | drink cold sweet
22 mangolassi blender trop3+yogurt | Mango lassi | drink cold sweet spoon?
23 peachsmoothie blender peach+yogurt | Peach smoothie | drink cold sweet spoon?
23 cucumbercooler blender salad3+fruit3 | Cucumber and lemon cooler | drink cold sweet? savoury?
24 abcjuice blender apple+beet+root3 | Apple, beetroot and carrot juice | drink cold sweet? savoury?
24 blackbsmoothie blender blackb+fruit4+yogurt | Blackberry smoothie | drink cold sweet spoon?
25 pineapplejuice blender fruit5 | Pineapple juice | drink cold sweet
25 limecooler blender trop1+green2+sweet1 | Lime and mint cooler | drink cold sweet? savoury?
26 caramelshake blender caramel+milk2 | Caramel milkshake | drink cold sweet spoon?
26 berryicedtea board tea3+raspb+ice2 | Raspberry iced tea | drink cold sweet
27 pinklemonade board lemonade+fruit2+ice2 | Strawberry lemonade on ice | drink cold sweet
27 pomegjuice blender pomeg | Pomegranate juice | drink cold sweet
28 slushy blender fruit1+ice3 | Cherry slush | drink cold sweet spoon?
28 cookieshake blender cookie+milk2 | Cookie milkshake | drink cold sweet spoon?
29 orangefizz board orangejuice+pomeg+ice2 | Sunrise punch | drink cold sweet
29 beetsmoothie blender beet+raspb+yogurt | Beetroot and raspberry smoothie | drink cold sweet spoon?
30 pearginger blender pear+spice2+yogurt | Pear and ginger smoothie | drink cold sweet spoon?
31 pumpkinsmoothie blender root5+cinnamon+milk1 | Pumpkin smoothie | drink cold sweet spoon?
32 carrotcakesmoothie blender root3+cinnamon+yogurt | Carrot cake smoothie | drink cold sweet spoon?
33 coffeesmoothie blender espresso+fruit4+oats | Coffee breakfast smoothie | drink cold sweet spoon?
34 matchasmoothie blender tea6+fruit4+yogurt | Matcha smoothie | drink cold sweet spoon?
35 yogparfait board yogurt+raspb+oats | Raspberry yogurt pot | cold sweet spoon
37 avosmoothie blender green5+milk1+sweet3 | Avocado smoothie | drink cold sweet spoon?
39 mintlemonade board lemonade+green2+ice2 | Mint lemonade on ice | drink cold sweet
42 cooler blender fruit5+fruit1 | Pineapple and cherry cooler | drink cold sweet
43 tropical blender fruit5+fruit4+trop3 | Tropical smoothie | drink cold sweet spoon?
44 kiwismoothie blender kiwi+apple+yogurt | Kiwi and apple smoothie | drink cold sweet spoon?
45 coconutcooler blender fruit5+trop4 | Pineapple coconut cooler | drink cold sweet spoon?
45 kiwijuice blender kiwi+trop1 | Kiwi and lime juice | drink cold sweet
46 mocktail board limecooler+ice3 | Virgin mojito | drink cold sweet
46 peanutshake blender nut3+fruit4+milk2 | Peanut butter and banana shake | drink cold sweet spoon?
47 mangococo blender trop3+trop4+milk1 | Mango coconut smoothie | drink cold sweet spoon?
48 papayasmoothie blender papaya+trop1+yogurt | Papaya and lime smoothie | drink cold sweet spoon?
49 tropicaljuice blender fruit5+trop3+trop2 | Tropical juice | drink cold sweet
50 passionsmoothie blender passion+trop3+yogurt | Passion fruit smoothie | drink cold sweet spoon?
51 passionfizz board passion+lemonade+ice2 | Passion fruit punch | drink cold sweet
52 honeyoatshake blender oats+nut4+milk1 | Honey oat smoothie | drink cold sweet spoon?
53 hazelshake blender hazel+sweet4+milk2 | Chocolate hazelnut shake | drink cold sweet spoon?
54 smoothiebowl board bluebsmoothie+granola+fruit4 | Smoothie bowl | cold sweet spoon crunchy?
55 sunsetcocktail board mangolassi+pomeg+ice3 | Mango sunset | drink cold sweet spoon?
# bakery
2 cookie oven flour2+sweet1 | Cookies | hot? cold? sweet hands crunchy
2 oatcookies oven oats+sweet2+milk3 | Oat cookies | cold? hot? sweet hands crunchy
2 flapjacks oven oats+sweet3+milk3 | Syrup flapjacks | cold? hot? sweet hands
P2 syrupbiscuits oven flour2+sweet3 | Syrup biscuits | hot? cold? sweet hands crunchy
0 -dough bowl flour2+milk1+egg1 | Dough
0 -batter bowl flour2+egg2+sweet2 | Cake batter
0 -pastry bowl flour2+milk3+egg1 | Pastry
3 bread oven dough+flour1 | Crusty bread | hot? cold? savoury? hands crunchy?
0 -buns oven dough+egg1 | Burger buns
3 scones oven flour2+milk2+milk3 | Scones | hot? cold? sweet? savoury? hands
3 cake oven batter+milk3 | Sponge cake | cold? sweet hands? spoon?
3 choccake oven batter+sweet4 | Chocolate cake | cold? sweet hands? spoon?
3 baguette oven dough+flour2 | Baguette | hot? cold? savoury? hands
0 -choux oven flour2+milk3+egg2 | Choux puffs
0 -crisppastry oven pastry+sweet2 | Crisp pastry
P3 shortbread oven flour2+milk3+sweet2 | Shortbread | hot? cold? sweet hands crunchy
4 croissant oven pastry+egg1 | Croissant | hot? cold? sweet? savoury? hands crunchy?
4 choccroissant oven pastry+sweet4 | Chocolate croissant | hot? cold? sweet hands crunchy?
4 cherrypie oven pastry+fruit1 | Cherry pie | hot? cold? sweet hands? spoon? crunchy?
4 meringue oven egg3+sweet2 | Meringue | cold sweet spoon? crunchy
5 muffin oven flour2+egg1+sweet2 | Muffin | hot? cold? sweet hands
5 choccookies oven flour2+sweet4+milk3 | Chocolate cookies | cold? hot? sweet hands crunchy
5 bananabread oven batter+fruit4 | Banana bread | hot? cold? sweet hands
6 strawberrytart oven pastry+fruit2+sweet1 | Strawberry tart | hot? cold? sweet hands? spoon? crunchy?
6 lemoncake oven batter+fruit3 | Lemon drizzle cake | cold? hot? sweet hands? spoon?
7 applepie oven pastry+apple+sweet1 | Apple pie | hot? cold? sweet hands? spoon? crunchy?
7 orangecake oven batter+trop2 | Orange cake | hot? cold? sweet hands? spoon?
8 carrotcake oven batter+root3 | Carrot cake | hot? cold? sweet hands? spoon?
8 jam pot fruit2+sweet1 | Strawberry jam | cold? sweet spoon?
9 bluebmuffin oven flour2+egg1+blueb | Blueberry muffin | cold? hot? sweet hands
9 custardtart oven pastry+egg2+milk1 | Custard tart | hot? cold? sweet hands? spoon?
9 jamtoast board bread+jam | Bread and jam | hot? cold? sweet hands
10 pavlova board meringue+cream+fruit2 | Strawberry pavlova | cold sweet spoon crunchy?
10 gingerbread oven flour2+spice2+sweet3 | Gingerbread | hot? cold? sweet hands crunchy
11 bagel oven dough+root2 | Onion bagel | hot? cold? savoury hands
12 applecrumble oven apple+oats+milk3 | Apple crumble | hot sweet spoon crunchy?
12 doughnut fryer dough+sweet1 | Doughnut | hot? cold? sweet hands
P12 toffeedoughnut board doughnut+caramel | Toffee doughnut | hot? cold? sweet hands
13 creamscone board scones+cream+fruit2 | Strawberry scones | cold? hot? sweet hands
14 profiteroles board choux+cream+sweet4 | Profiteroles | hot? cold? sweet hands? spoon? crunchy?
14 churros fryer flour2+sweet2 | Churros | hot sweet hands crunchy?
P14 lemontart oven pastry+fruit3+egg2+sweet1 | Lemon tart | hot? cold? sweet hands? spoon?
15 toffeeapples pot apple+caramel | Toffee apples | cold? hot? sweet hands crunchy
15 chocdoughnut board doughnut+sweet4 | Chocolate doughnut | hot? cold? sweet hands
16 chocstrawberries board fruit2+sweet4 | Chocolate strawberries | cold sweet hands
17 rasptart oven pastry+raspb+sweet4 | Raspberry chocolate tart | cold? hot? sweet hands? spoon?
18 marshsquares pot oats+marsh+milk3 | Marshmallow squares | cold? hot? sweet hands
18 smores oven cookie+marsh+sweet4 | S'mores | hot? cold? sweet hands crunchy?
19 eclairs board choux+cream+espresso | Coffee éclairs | cold sweet hands
20 pumpkinpie oven pastry+root5+egg2 | Pumpkin pie | hot? cold? sweet hands? spoon?
21 cinnamonrolls oven dough+cinnamon+sweet1 | Cinnamon rolls | hot? cold? sweet hands
22 brownies oven flour2+nut2+sweet4 | Walnut brownies | hot? cold? sweet hands
23 granola oven oats+nut2+nut4 | Honey granola | cold sweet spoon crunchy
24 peachcobbler oven peach+flour2+milk3 | Peach cobbler | hot sweet spoon
24 blackbcrumble oven blackb+apple+oats | Blackberry and apple crumble | hot sweet spoon crunchy?
25 redvelvet oven batter+beet+sweet4 | Red velvet cake | cold? hot? sweet hands? spoon?
25 marmalade pot trop2+sweet2 | Marmalade | cold? hot? sweet spoon
26 lemonmeringue oven pastry+fruit3+egg3 | Lemon meringue pie | hot? cold? sweet hands? spoon?
26 bakedapples oven apple+cinnamon+sweet3 | Baked apples | hot sweet spoon
27 marmaladetoast board bread+marmalade | Toast and marmalade | cold? hot? sweet hands crunchy?
28 poachedpears pot pear+cinnamon+sweet2 | Poached pears | hot? cold? sweet spoon
29 gingerhouse board gingerbread+sweet2+marsh | Gingerbread house | hot? cold? sweet hands crunchy
30 croquembouche stand choux+caramel+cream | Croquembouche | hot? cold? sweet hands? spoon? crunchy?
31 jamdoughnut board doughnut+jam | Jam doughnut | cold? hot? sweet hands
32 millefeuille board crisppastry+cream+fruit2 | Mille-feuille | hot? cold? sweet hands? spoon? crunchy?
33 banoffee board cookie+fruit4+caramel+cream | Banoffee pie | cold sweet spoon? hands? crunchy?
34 etonmess board meringue+cream+raspb | Raspberry meringue mess | cold sweet spoon crunchy?
P37 pralinecroissant oven pastry+sweet4+hazel | Praline croissant | hot? cold? sweet hands crunchy?
42 baklava oven pastry+nut2+nut4 | Baklava | hot? cold? sweet hands crunchy
43 almondcroissant oven pastry+nut1 | Almond croissant | hot? cold? sweet? savoury? hands crunchy?
44 almondbiscuits oven flour2+nut1+sweet1 | Almond biscuits | hot? cold? sweet? savoury? hands crunchy
45 coconutcake board cake+trop4+cream | Coconut cake | hot? cold? sweet hands? spoon?
45 peartart oven pastry+pear+nut1 | Pear and almond tart | cold? hot? sweet hands? spoon?
46 tropicalpavlova board meringue+cream+trop3+fruit5 | Tropical pavlova | cold sweet spoon crunchy?
46 honeycake oven batter+nut4 | Honey cake | hot? cold? sweet hands? spoon?
47 berrygranola board granola+yogurt+fruit2 | Berry granola sundae | cold sweet spoon crunchy?
48 peanutcookies oven flour2+nut3+sweet1 | Peanut butter cookies | cold? hot? sweet hands crunchy
49 pecanpie oven pastry+hazel+sweet3 | Hazelnut syrup pie | cold? hot? sweet hands? spoon?
54 pistbaklava oven pastry+pist+sweet3 | Pistachio baklava | cold? hot? sweet hands crunchy
# stand
7 choccheesecake stand cookie+milk4+sweet4 | Chocolate cheesecake | cold sweet hands? spoon?
8 strawberrycake stand cake+fruit2+cream | Strawberry cake | cold? sweet hands? spoon?
11 vanillacheesecake stand cookie+milk4+syr1 | Vanilla cheesecake | cold sweet hands? spoon?
15 victoria stand cake+jam+cream | Victoria sponge | hot? cold? sweet hands? spoon?
18 mintcake stand choccake+green2+cream | Mint chocolate cake | hot? cold? sweet hands? spoon?
24 walnutcake stand cake+espresso+nut2+cream | Coffee and walnut cake | hot? cold? sweet hands? spoon?
25 bluebcheesecake stand cookie+milk4+blueb | Blueberry cheesecake | cold sweet hands? spoon?
27 lemoncheesecake stand cookie+milk4+fruit3 | Lemon cheesecake | cold sweet hands? spoon?
28 blackforest stand choccake+fruit1+cream | Black Forest cake | hot? cold? sweet hands? spoon?
29 raspcake stand cake+raspb+cream | Raspberry cream cake | cold? hot? sweet hands? spoon?
P31 chocorange stand choccake+trop2+cream | Chocolate orange cake | hot? cold? sweet hands? spoon?
P33 mangocheesecake stand cookie+trop3+milk4 | Mango cheesecake | cold sweet hands? spoon?
34 caramelcheesecake stand cookie+milk4+caramel | Caramel cheesecake | cold sweet hands? spoon?
39 celebrationcake stand cake+fruit2+cream+sweet5 | Celebration cake | hot? cold? sweet hands? spoon?
40 peachcake stand cake+peach+cream | Peaches and cream cake | cold? hot? sweet hands? spoon?
P44 opera stand choccake+espresso+cream | Opera cake | hot? cold? sweet hands? spoon?
45 hummingbird stand bananabread+fruit5+cream | Banana pineapple cake | hot? cold? sweet hands? spoon?
48 frostedcarrot stand carrotcake+milk4+cream+nut2 | Frosted carrot cake | cold? hot? sweet hands? spoon?
P50 weddingcake stand cake+choccake+cream+fruit2 | Wedding cake | hot? cold? sweet hands? spoon?
51 passioncake stand cake+passion+cream | Passion fruit cake | cold? hot? sweet hands? spoon?
55 pistcake stand cake+pist+cream | Pistachio cake | cold? hot? sweet hands? spoon?
56 fruitcake stand cake+cream+kiwi+blueb | Fruit-topped gateau | cold? hot? sweet hands? spoon?
P57 tropicalgateau stand cake+cream+trop3+trop4 | Tropical gateau | hot? cold? sweet hands? spoon?
58 goldcake stand honeycake+cream+sweet5 | Golden anniversary cake | hot? cold? sweet hands? spoon?
# sweets
4 fruitsalad board fruit2+fruit4+apple | Fruit salad | cold sweet spoon?
14 vanilla freezer milk2+sweet2 | Vanilla ice cream | cold sweet spoon
16 chocice freezer milk2+sweet4 | Chocolate ice cream | cold sweet spoon
16 sorbet freezer fruit2+sweet2 | Strawberry sorbet | cold sweet spoon
17 lemonsorbet freezer fruit3+sweet2 | Lemon sorbet | cold sweet spoon
17 bananasplit board vanilla+fruit4+cream | Banana split | cold sweet spoon
18 mintchoc freezer milk2+sweet4+green2 | Mint chocolate ice cream | cold sweet spoon
P18 lemonripple freezer fruit3+sweet3+milk2 | Lemon ripple ice cream | cold sweet spoon
19 fruitplatter board melon+grape+trop2 | Fruit platter | cold sweet hands
P19 alaska oven cake+vanilla+egg3 | Baked Alaska | hot? cold? sweet spoon?
20 custard steamer egg3+milk1 | Little custards | hot? cold? sweet spoon
P20 browniesundae board vanilla+choccake+cream+sweet4 | Grand chocolate sundae | cold sweet spoon
21 cremecaramel steamer egg3+milk1+caramel | Crème caramel | hot? cold? sweet spoon
23 mangosorbet freezer trop3+sweet2 | Mango sorbet | cold sweet spoon
24 waffles waffle flour2+egg2+milk1 | Waffles | hot sweet? savoury? hands? crunchy?
25 limepie freezer cookie+trop1+cream | Frozen lime pie | cold sweet hands? spoon? crunchy?
26 honeywaffles board waffles+nut4 | Honey waffles | hot sweet hands? crunchy?
27 icewaffles board waffles+vanilla | Ice cream waffles | hot? cold? sweet spoon? crunchy?
34 sundae board vanilla+cream+fruit1 | Sundae | cold sweet spoon
36 pannacotta freezer cream+syr1+raspb | Raspberry panna cotta | cold sweet spoon
36 tiramisu freezer cake+espresso+cream | Tiramisu | cold sweet spoon
37 frozenyogurt freezer yogurt+blueb+sweet2 | Blueberry frozen yogurt | cold sweet spoon
38 glory board vanilla+sorbet+cream | Knickerbocker glory | cold sweet spoon
38 chocmousse freezer cream+sweet4+egg1 | Chocolate mousse | cold sweet spoon
39 raspsorbet freezer raspb+sweet2 | Raspberry sorbet | cold sweet spoon
P39 islandsundae board vanilla+trop3+fruit5+cream | Island sundae | cold sweet spoon
40 peachmelba board vanilla+peach+raspb | Peach Melba | cold sweet spoon
41 churrosundae board churros+vanilla+caramel | Churro sundae | cold sweet spoon? crunchy?
42 ricepudding pot rice2+milk1+sweet1 | Rice pudding | hot cold? sweet spoon
44 browniestack board brownies+vanilla+caramel | Brownie sundae | cold sweet spoon? crunchy?
45 coconutice freezer trop4+milk2+sweet1 | Coconut ice cream | cold sweet spoon
46 stickyrice board ricebowl+trop3+trop4 | Mango sticky rice | hot? cold? sweet spoon?
47 berrywaffles board waffles+fruit2+cream | Strawberry waffles | hot sweet hands? crunchy?
48 chocwaffles board waffles+sweet4+cream | Chocolate waffles | hot sweet hands? crunchy?
50 baklavasundae board baklava+vanilla+nut4 | Baklava sundae | cold sweet spoon crunchy?
P51 dessertboard board cherrypie+brownies+fruit2 | Dessert board | hot? cold? sweet hands? spoon?
54 pistice freezer pist+milk2+sweet1 | Pistachio ice cream | cold sweet spoon
57 fountain board sweet5+fruit2+marsh+fruit4 | Chocolate fountain | hot? cold? sweet hands? spoon? crunchy?
# breakfast
3 friedegg pan egg1 | Fried egg | hot savoury
3 scrambled pan egg2+milk3 | Scrambled eggs | hot savoury
3 crispybacon pan meat1 | Crispy bacon | hot savoury hands? crunchy
3 sausages pan meat2 | Fried sausages | hot savoury hands?
3 baconeggs pan egg1+meat1 | Bacon and eggs | hot savoury crunchy?
3 pancakes pan flour2+milk1+egg1 | Pancakes | hot sweet? savoury?
4 omelette pan egg2+milk4 | Omelette | hot savoury
4 syruppancakes board pancakes+sweet3 | Syrup pancakes | hot sweet
4 frenchtoast pan bread+egg2 | French toast | hot sweet? savoury?
P4 croque pan bread+meat1+milk4+egg1 | Croque madame | hot savoury hands? crunchy?
5 grilledcheese pan bread+milk4 | Toasted cheese | hot savoury hands crunchy?
5 berrypancakes board pancakes+fruit2 | Berry pancakes | hot sweet
6 breakfastroll board buns+baconeggs | Bacon and egg roll | hot savoury hands
6 applepancakes board pancakes+apple+cream | Apple pancakes | hot sweet spoon?
7 bluebpancakes pan flour2+milk1+egg1+blueb | Blueberry pancakes | hot sweet hands? spoon?
7 quiche oven pastry+egg2+milk4 | Cheese quiche | hot? cold? savoury hands? crunchy?
8 spanishomelette pan egg2+root4+root2 | Spanish omelette | hot? cold? savoury
8 boiledeggs pot egg2 | Boiled eggs | hot? cold? savoury spoon? hands?
9 porridge pot oats+milk1 | Porridge | hot sweet? savoury? spoon
10 fullbreakfast pan egg1+meat1+meat2+salad4 | Full breakfast | hot savoury crunchy?
11 breakfasttray board croissant+trop2+espresso | Breakfast tray | hot? cold? sweet? savoury? hands?
12 grandpancakes board pancakes+fruit2+fruit4+sweet3 | Grand pancake stack | hot sweet hands? spoon?
16 bluebporridge pot oats+milk1+blueb | Blueberry porridge | hot sweet spoon
18 mushomelette pan egg2+mush2 | Mushroom omelette | hot savoury
22 avotoast board bread+green5 | Avocado toast | hot? cold? savoury hands crunchy?
0 -poached steamer egg2 | Poached eggs
21 appleporridge pot oats+milk1+apple+cinnamon | Apple and cinnamon porridge | hot sweet spoon
22 eggsontoast board bread+scrambled | Scrambled eggs on toast | hot savoury hands? crunchy?
23 breakfastburrito board softtortilla+scrambled+crispybacon | Breakfast burrito | hot savoury hands crunchy?
26 quailtoast pan bread+quail+milk3 | Quail eggs on toast | cold? hot? savoury hands crunchy?
27 hashbrown waffle root4+egg1 | Hash browns | hot savoury hands? crunchy
P28 breakfastwaffles board waffles+baconeggs+syr5 | Breakfast waffles | hot sweet? savoury crunchy?
30 hamomelette pan egg2+cured1+milk4 | Ham and cheese omelette | hot savoury
31 duckeggomelette pan duckegg+milk3+root2 | Duck egg omelette | hot savoury
37 avobreakfast board bread+green5+friedegg | Avocado breakfast | hot savoury crunchy?
48 grandbreakfast board hashbrown+baconeggs+garlicmush | Grand breakfast | hot savoury crunchy?
49 chickenwaffles board waffles+friedchicken+sweet3 | Fried chicken and waffles | hot sweet? savoury hands? crunchy?
52 benedict board buns+poached+hollandaise+cured1 | Eggs Benedict | hot savoury
# sandwich
3 cheesesandwich board bread+milk4 | Cheese sandwich | cold savoury hands
5 deli board bread+milk4+salad4 | Cheese and tomato sandwich | cold savoury hands
0 -panmeatballs pan meat3+egg1+root2 | Fried meatballs
6 blt board bread+crispybacon+salad2+salad4 | BLT sandwich | hot? cold? savoury hands crunchy?
0 -beanpatty pan kidney+crumbs+spice1 | Spicy bean patty
8 saladsandwich board bread+salad2+salad3+root3 | Salad sandwich | cold savoury hands crunchy?
0 -patty grill meat3 | Grilled patty
10 grilledchicken grill chick3 | Grilled chicken | hot savoury
0 -chickbacon grill chick3+meat1 | Grilled chicken and bacon
0 -baconpatty grill meat3+meat1 | Bacon-topped patty
11 crabsandwich board bread+crab+mayo+salad2 | Crab sandwich | cold savoury hands
12 salmonbagel board bagel+grilledsalmon+milk4 | Salmon bagel | hot? cold? savoury hands
13 tunasandwich board bread+tunasteak+mayo+salad3 | Tuna sandwich | cold savoury hands
13 grilledpork grill pork+soy | Soy-grilled pork | hot savoury
P13 baconburger board buns+baconpatty+milk4 | Bacon cheeseburger | hot savoury hands crunchy?
14 crispychicken fryer chick3+crumbs | Crispy chicken | hot savoury hands? crunchy
14 falafel fryer chickpeas+spice3+spice4 | Falafel | hot savoury hands crunchy
15 fishburger board buns+batteredfish+mayo+salad2 | Fish burger | hot savoury hands crunchy?
0 -mushpatty grill meat3+mush2 | Mushroom-topped patty
16 grilledmush grill mush3+spice3 | Grilled mushroom | hot savoury
17 hotdog board baguette+sausages+ketchup | Hot dog | hot savoury hands
18 bruschetta board bread+salad4+spice3 | Bruschetta | hot? cold? savoury hands crunchy
19 mushburger board buns+grilledmush+salad2 | Mushroom burger | hot savoury hands
20 eggsandwich board bread+boiledeggs+mayo | Egg mayonnaise sandwich | cold savoury hands
22 bao board steambuns+stickychicken+salad3 | Sticky chicken bao | hot savoury hands
23 picnic board cheesesandwich+apple+fruit2 | Picnic hamper | hot? cold? sweet? savoury? hands?
25 nuttoast board bread+nut3 | Peanut butter toast | hot? cold? sweet? savoury? hands crunchy?
26 prawnroll board buns+garlicprawns+mayo+salad2 | Prawn roll | hot? cold? savoury hands
27 burger board buns+patty+salad2 | Hamburger | hot savoury hands
28 cheeseburger board buns+patty+milk4+ketchup | Cheeseburger | hot savoury hands
29 club board bread+chickbacon+salad4+mayo | Club sandwich | hot? cold? savoury hands crunchy?
30 chickenbacon board buns+chickbacon+milk4+salad4 | Chicken and bacon sandwich | hot? cold? savoury hands
31 bbqburger board buns+patty+bbqsauce+root2 | Barbecue burger | hot savoury hands
32 caesarwrap board softtortilla+grilledchicken+salad2+mayo | Chicken Caesar wrap | cold? hot? savoury hands
33 chickenburger board buns+crispychicken+salad2+mayo | Crispy chicken burger | hot savoury hands crunchy?
34 fishtacos board softtortilla+batteredfish+salad2+fruit3 | Fish tacos | hot savoury hands crunchy?
35 falafelwrap board softtortilla+falafel+salad3+yogurt | Falafel wrap | hot? cold? savoury hands crunchy?
35 meatballsub board baguette+panmeatballs+tomsauce+milk4 | Meatball baguette | hot savoury hands
36 beanburger board buns+beanpatty+salad2+ketchup | Spicy bean burger | hot savoury hands
36 quesadilla grill softtortilla+grilledchicken+milk4 | Chicken quesadilla | hot savoury hands
36 banhmi board baguette+grilledpork+root3+salad3 | Vietnamese pork baguette | cold? hot? savoury hands crunchy?
37 pestochicken board baguette+grilledchicken+pesto+salad4 | Pesto chicken baguette | hot savoury hands
38 mushcheeseburger board buns+mushpatty+milk4 | Mushroom cheeseburger | hot savoury hands
39 burrito board softtortilla+grilledchicken+ricebowl+guacamole | Chicken burrito | hot savoury hands
40 lobsterroll board buns+grilledlobster+mayo | Lobster roll | hot? cold? savoury hands
46 panini waffle bread+milk4+salad4 | Toasted panini | hot savoury hands crunchy
P47 muffuletta board bread+cured2+fine1+olives | Deli stack | hot? cold? savoury hands
28 naan clay dough+yogurt | Naan bread | hot savoury hands
29 tandoori clay chick3+spice4+yogurt | Tandoori chicken | hot savoury
30 garlicnaan clay dough+spice3 | Garlic naan | hot savoury hands
51 tandooriwrap board naan+tandoori+salad3 | Tandoori chicken wrap | hot savoury hands
52 truffleburger board buns+patty+milk4+mush4 | Truffle burger | hot savoury hands
53 hamsandwich board bread+cured1+mustard | Ham and mustard sandwich | cold savoury hands
53 hamcroissant oven pastry+cured1+milk4 | Ham croissant | hot? cold? savoury hands
54 bluecheeseburger board buns+patty+fine2 | Blue cheese burger | hot savoury hands
54 cuban waffle baguette+cured1+milk4+pickles | Pressed ham sandwich | hot savoury hands crunchy?
55 briebaguette board baguette+fine3+nut4 | Brie and honey baguette | hot? cold? savoury hands
55 pastramisandwich board bread+pastrami+pickles+mustard | Pastrami sandwich | cold? hot? savoury hands
56 smokeburger board buns+patty+gouda+bbqsauce | Smokehouse burger | hot savoury hands
56 prosciuttobaguette board baguette+prosciutto+fine1+green1 | Prosciutto and basil baguette | cold? hot? savoury hands
56 brisketroll board buns+brisket+bbqsauce+salad2 | Brisket roll | hot savoury hands
58 pulledroll board buns+pulledchicken+root3+mayo | Pulled chicken roll | hot savoury hands
P58 towerburger board buns+baconpatty+salad4+pickles | Tower burger | hot savoury hands
59 philly board baguette+slowbeef+milk4+root2 | Cheesesteak baguette | hot savoury hands
59 pulledpork slow pork+bbqsauce | Pulled pork | hot savoury
59 pulledporkbun board buns+pulledpork+apple | Pulled pork and apple bun | hot savoury hands
# pizza
10 pizza oven dough+tomsauce+milk4 | Pizza | hot savoury hands
12 seafoodpizza oven dough+tomsauce+fish1+squid | Seafood pizza | hot savoury hands
24 vegpizza oven dough+tomsauce+milk4+salad5 | Pepper pizza | hot savoury hands
25 pineapplepizza oven dough+tomsauce+milk4+fruit5 | Pineapple pizza | hot sweet? savoury hands
P26 pestopizza oven dough+pesto+milk4 | Pesto pizza | hot savoury hands
28 garlicbread grill bread+spice3+milk3 | Garlic bread | hot savoury hands crunchy
P34 trufflepizza clay dough+tomsauce+milk4+mush4 | Truffle pizza | hot savoury hands
P46 fourcheese clay dough+fine1+fine2+fine4 | Three cheese pizza | hot savoury hands
P49 calzone oven dough+fine1+cured2+mush2 | Calzone | hot savoury hands
51 mushpizza clay dough+tomsauce+milk4+mush2 | Mushroom pizza | hot savoury hands
52 salamipizza clay dough+tomsauce+fine1+cured2 | Salami pizza | hot savoury hands
53 margherita clay dough+tomsauce+fine1+green1 | Pizza Margherita | hot savoury hands
57 goatpizza clay dough+goat+root2+nut4 | Goat's cheese and onion pizza | hot savoury hands
# pasta
6 mac pot pasta+milk4 | Macaroni cheese | hot savoury spoon?
P8 lasagne oven lasagnesheets+meat3+tomsauce+milk4 | Lasagne | hot savoury spoon?
9 pomodoro pot pasta+tomsauce | Tomato pasta | hot savoury
0 -rawravioli board lasagnesheets+fish5 | Uncooked ravioli
P9 carbonara pot pasta+meat1+egg2+milk4 | Carbonara | hot savoury
10 pestopasta pot pasta+pesto | Pesto pasta | hot savoury
11 prawnlinguine pot pasta+fish1+spice3 | Garlic prawn pasta | hot savoury
19 mushpasta pot pasta+mush2+cream | Creamy mushroom pasta | hot savoury
21 pastabake oven pasta+meat2+tomsauce+milk4 | Sausage pasta bake | hot savoury
27 crabpasta pot pasta+crab+spice1 | Chilli crab pasta | hot savoury
32 meatballs pot pasta+panmeatballs+tomsauce | Pasta and meatballs | hot savoury
38 cannelloni oven lasagnesheets+green3+milk4+tomsauce | Spinach cannelloni | hot savoury
41 trufflepasta pot pasta+mush4 | Truffle pasta | hot savoury
42 trufflemac oven mac+mush4 | Truffle macaroni | hot savoury
0 -ragu slow meat3+tomsauce | Slow-cooked ragù
P54 grandlasagne oven lasagnesheets+ragu+milk4+fine4 | Grand lasagne | hot savoury
58 ragupasta pot pasta+ragu | Pasta with ragù | hot savoury
59 ravioli pot rawravioli+milk3 | Lobster ravioli | hot savoury
# salad
5 gardensalad board salad2+salad4 | Garden salad | cold savoury crunchy?
6 bacsalad board salad2+salad4+baconeggs | Bacon and egg salad | hot? cold? savoury
P6 rainbowsalad board salad4+salad3+root3+root1 | Rainbow salad | cold savoury crunchy
7 hummus blender chickpeas+fruit3+spice3 | Hummus | cold savoury spoon?
10 slaw board root3+root2+mayo | Carrot slaw | cold savoury crunchy
21 guacamole board green5+salad4+fruit3 | Guacamole | cold savoury spoon?
23 crabavo board crab+green5+trop1 | Crab and avocado salad | cold savoury
24 hummusplate board hummus+root3+salad3+celery | Hummus and crudités | cold savoury hands crunchy
25 waldorf board apple+celery+nut2+mayo | Waldorf salad | cold savoury sweet? crunchy
29 caesarsalad board salad2+grilledchicken+bread+mayo | Chicken Caesar salad | cold? hot? savoury crunchy?
30 caprese board salad4+fine1+green1 | Caprese salad | cold savoury
32 tunasalad board tunasteak+boiledeggs+salad2+salad4 | Tuna and egg salad | cold savoury
43 summerrolls board rice4+garlicprawns+green2+salad3 | Summer rolls | cold savoury hands
P48 tapas board garlicprawns+cured3+olives | Tapas board | hot savoury hands?
52 greeksalad board salad3+salad4+feta+olives | Greek salad | cold savoury crunchy?
53 melonfeta board melon+feta+green2 | Watermelon and feta salad | cold savoury? sweet?
54 beetgoat board beet+goat+nut2 | Beetroot and goat's cheese salad | cold savoury crunchy?
55 cheeseboard board fine2+fine3+fine4+grape | Cheese board | hot? cold? savoury hands?
56 peachham board peach+prosciutto+green3 | Peach and prosciutto salad | cold savoury? sweet?
56 antipasti board prosciutto+olives+fine1+bread | Antipasti board | cold savoury hands
57 mezze board hummus+falafel+olives+feta | Mezze plate | cold? hot? savoury hands crunchy?
# soup
7 tomatosoup pot salad4+root2 | Tomato soup | hot savoury spoon
P7 onionsoup pot root2+bread+milk4 | French onion soup | hot savoury spoon
14 pumpkinsoup pot root5+milk1 | Pumpkin soup | hot savoury spoon
9 chowder pot corn2+milk2 | Corn chowder | hot savoury spoon
10 peasoup pot peas+milk2 | Pea soup | hot savoury spoon
11 vegsoup pot root2+root3+root4 | Vegetable soup | hot savoury spoon
12 fishchowder pot fish2+fish3+milk1+root4 | Seafood chowder | hot savoury spoon
13 potatosoup pot root4+milk2+root2 | Potato soup | hot savoury spoon
16 beetsoup pot beet+root2+cream | Beetroot soup | hot savoury spoon
17 chickensoup pot chick3+corn2+root3 | Chicken and corn soup | hot savoury spoon
18 mushsoup pot mush2+milk2 | Mushroom soup | hot savoury spoon
19 cauliflowersoup pot cauli+milk4 | Cauliflower cheese soup | hot savoury spoon
20 minestrone pot kidney+pasta+tomsauce | Minestrone | hot savoury spoon
21 gazpacho blender salad4+salad3+spice3 | Gazpacho | cold savoury spoon
22 misosoup pot tofu+nori+soy | Tofu and seaweed soup | hot savoury spoon
23 noodlesoup pot udon+egg2+spice2 | Noodle soup | hot savoury spoon
P23 dumplingsoup pot dumplings+spice2+green3 | Dumpling soup | hot savoury spoon
24 sausagestew pot meat2+kidney+tomsauce | Sausage and bean stew | hot savoury spoon
28 ramen board noodlesoup+grilledchicken+nori | Chicken ramen | hot savoury spoon
30 sweetpotsoup pot sweetpot+spice1+cream | Spicy sweet potato soup | hot savoury spoon
39 bisque pot fish5+cream+tomsauce | Lobster bisque | hot savoury spoon
44 broccolisoup pot green4+cream+nut1 | Broccoli and almond soup | hot savoury spoon
P52 winterstew slow meat4+mush2+root5 | Winter stew | hot savoury spoon?
54 porcinisoup pot porcini+cream+root2 | Porcini soup | hot savoury spoon
58 bistroramen board noodlesoup+slowbeef+poached | Beef ramen | hot savoury spoon
# veg
5 bakedpotato oven root4 | Baked potato | hot savoury
P5 loadedpotato board bakedpotato+milk4 | Loaded potato | hot savoury
6 mash pot root4+milk3 | Mashed potato | hot savoury spoon
6 popcorn pot corn1 | Popcorn | hot? cold? sweet? savoury? hands crunchy
7 bakedbeans pot kidney+tomsauce | Baked beans | hot savoury spoon
8 roastroots oven parsnip+root3+beet | Roast root vegetables | hot savoury
9 butterpopcorn pot corn1+milk3 | Butter popcorn | hot? cold? savoury hands crunchy
10 caramelpopcorn pot corn1+caramel | Caramel popcorn | hot? cold? sweet hands crunchy
11 sausagemash board sausages+mash | Sausages and mash | hot savoury
12 fries fryer root4 | Fries | hot savoury hands crunchy
13 grilledcorn grill corn2+milk3 | Grilled corn | hot savoury hands? crunchy?
14 sweetfries fryer sweetpot | Sweet potato fries | hot savoury sweet? hands crunchy
15 rings fryer root2+flour2 | Onion rings | hot savoury hands crunchy
P16 chocpopcorn pot corn1+sweet4+milk3 | Chocolate popcorn | hot? cold? sweet hands crunchy
17 garlicmush pan mush1+spice3+milk3 | Garlic mushrooms | hot savoury
P17 fritters fryer corn3+flour2+egg1 | Corn fritters | hot savoury hands? crunchy
18 kalecrisps oven kale+spice1 | Kale crisps | cold? hot? savoury hands crunchy
19 spinachpie oven pastry+green3+milk4 | Spinach pie | hot? cold? savoury hands? crunchy?
P25 mushpie oven pastry+mush2+milk2 | Mushroom pie | hot savoury hands? crunchy?
18 garlicgreens wok green4+spice3 | Garlic broccoli | hot savoury crunchy?
21 steamedveg steamer green4+root3+gbeans | Steamed vegetables | hot savoury
22 beansontoast board bread+bakedbeans | Beans on toast | hot savoury hands? crunchy?
23 ratatouille pan courgette+aubergine+tomsauce | Ratatouille | hot savoury
26 stuffedcourgette oven courgette+meat3+milk4 | Stuffed courgettes | hot savoury
27 skewers grill salad5+root2 | Vegetable skewers | hot savoury hands?
28 grilledveg grill courgette+aubergine+salad5 | Grilled vegetables | hot? cold? savoury
29 roastparsnips oven parsnip+sweet3 | Syrup roast parsnips | hot savoury? sweet?
P29 stuffedmush oven mush3+milk4+green1 | Stuffed mushrooms | hot savoury hands?
30 cheesyfries board fries+milk4 | Cheesy fries | hot savoury hands crunchy?
32 loadedfries board fries+crispybacon+milk4 | Loaded fries | hot savoury hands? crunchy?
34 moussaka oven aubergine+meat3+milk4 | Moussaka | hot savoury
35 tortillachips fryer softtortilla | Tortilla chips | hot? cold? savoury hands crunchy
37 nachos board tortillachips+milk4+guacamole | Nachos | hot? cold? savoury hands crunchy
38 lemonasparagus pan asparagus+milk3+fruit3 | Lemon butter asparagus | hot savoury
39 loadednachos board tortillachips+milk4+kidney+spice1 | Loaded nachos | hot? cold? savoury hands crunchy
40 cauliflowercheese oven cauli+milk4+cream | Cauliflower cheese | hot savoury spoon?
41 trufflefries board fries+mush4 | Truffle fries | hot savoury hands crunchy
49 honeypumpkin clay root5+nut4 | Honey roast pumpkin | hot sweet? savoury?
51 roastcauli clay cauli+spice4+yogurt | Spiced roast cauliflower | hot savoury
P53 poutine board fries+slowbeef+fine1 | Poutine | hot savoury hands? crunchy?
# fish
9 garlicprawns pan fish1+milk3 | Butter prawns | hot savoury
10 grilledlobster grill fish5 | Grilled lobster | hot savoury
P10 surfturf board steak+grilledlobster | Surf and turf | hot savoury
11 mussels pot fish2+milk3+spice3 | Pot of mussels | hot savoury spoon?
11 sushi board ricebowl+fish4+nori | Sushi | cold savoury hands?
P11 fishpie oven fish3+mash+milk2 | Fish pie | hot savoury spoon?
12 grilledsalmon grill fish4+fruit3 | Grilled salmon | hot savoury
12 tunasteak grill tuna+soy | Grilled tuna steak | hot savoury
13 batteredfish fryer fish3+flour2 | Battered fish | hot savoury hands? crunchy
14 fishchips board batteredfish+fries | Fish and chips | hot savoury hands? crunchy
15 fishfingers fryer fish3+crumbs | Fish fingers | hot savoury hands crunchy
21 avosushi board ricebowl+green5+nori | Avocado sushi | cold savoury hands?
20 squidwok wok squid+spice1+salad5 | Chilli squid | hot savoury
18 chilliprawns wok fish1+spice1 | Chilli prawns | hot savoury hands?
21 gingerfish steamer fish3+spice2+soy | Steamed ginger fish | hot savoury
23 coconutprawns fryer fish1+trop4 | Coconut prawns | hot savoury hands? crunchy
P24 chillilobster wok fish5+spice1+spice3 | Chilli lobster | hot savoury hands?
26 fishcakes pan fish3+mash+egg1 | Fishcakes | hot savoury hands? crunchy?
27 crabcakes pan crab+crumbs+egg1 | Crab cakes | hot savoury hands? crunchy?
28 seafoodplatter board grilledlobster+garlicprawns+mussels | Seafood platter | hot savoury hands?
29 tunarolls board ricebowl+tuna+nori | Tuna rolls | cold savoury hands
30 scampi fryer fish1+crumbs | Fried prawns | hot savoury hands? crunchy
31 calamari fryer squid+flour2 | Fried squid rings | hot savoury hands crunchy
33 teriyakisalmon pan fish4+soy+sweet3 | Sticky soy salmon | hot savoury
35 salmonbowl board ricebowl+fish4+soy | Salmon rice bowl | hot? cold? savoury spoon?
P36 honeysalmon clay fish4+spice2+nut4 | Honey glazed salmon | hot sweet? savoury
38 crabrolls board ricebowl+crab+green5+nori | Crab and avocado rolls | cold savoury hands
41 thermidor oven fish5+milk4+mustard | Lobster thermidor | hot savoury
37 smokedsalmon smoker fish4 | Smoked salmon | hot? cold? savoury
P43 blinis board pancakes+smokedsalmon+yogurt | Smoked salmon blinis | hot? cold? savoury hands?
44 sushiplatter board sushi+avosushi+soy | Sushi platter | hot? cold? savoury hands?
P45 seafoodtower board grilledlobster+mussels+crab | Seafood tower | hot savoury hands?
47 pokebowl board ricebowl+tuna+trop3+green5 | Tuna and mango bowl | cold savoury spoon?
49 bento board ricebowl+grilledsalmon+root3+salad3 | Bento box | hot? cold? savoury
50 spicedsalmon clay fish4+spice4 | Spiced salmon | hot savoury
52 seafoodboil pot fish5+fish1+corn2+root4 | Seafood boil | hot savoury
P56 sushiboat board sushi+grilledlobster+salad3+soy | Sushi boat | hot? cold? savoury hands?
# meat
5 roastchicken oven chick4+root3 | Roast chicken | hot savoury
5 lemonthighs oven thigh+fruit3 | Lemon roast chicken thighs | hot savoury
6 porkapple pan pork+apple | Pork chop with apple | hot savoury
7 pasty oven pastry+meat3+root2 | Farmhouse pasty | hot savoury hands? crunchy?
14 roastbeef oven joint+root4 | Roast beef | hot savoury
9 roastlamb oven lamb+root4 | Roast lamb | hot savoury
10 steak grill meat4 | Grilled steak | hot savoury
12 wings grill chick1+sweet3 | Sticky wings | hot savoury hands?
13 stickyribs grill ribs+bbqsauce | Sticky barbecue ribs | hot savoury hands
14 friedchicken fryer chick2+flour2 | Fried chicken | hot savoury hands crunchy
15 chickenchips board friedchicken+fries | Chicken and chips | hot savoury hands? crunchy
16 roastduck oven duck+trop2 | Roast duck with orange | hot savoury sweet?
17 schnitzel pan pork+crumbs+egg1 | Pork schnitzel | hot savoury crunchy
19 chickenpie oven pastry+chick3+mush2+milk2 | Chicken and mushroom pie | hot savoury hands? crunchy?
22 roastturkey oven turkey+root3+parsnip | Roast turkey | hot savoury
23 toadstew pot thigh+root3+root4 | Chicken stew | hot savoury spoon?
29 steakfrites board steak+fries | Steak frites | hot savoury hands? crunchy?
30 buffalowings fryer chick1+spice1 | Hot chicken wings | hot savoury hands crunchy
P30 wellington oven steak+mush2+pastry | Beef Wellington | hot savoury crunchy?
32 kiev fryer chick3+crumbs+milk3+spice3 | Chicken Kiev | hot savoury hands? crunchy
33 parmigiana oven crispychicken+tomsauce+milk4 | Chicken parmigiana | hot savoury hands? crunchy?
35 peppersteak pan meat4+spice4+cream | Steak in pepper sauce | hot savoury
37 lambmint grill lamb+green2 | Minted lamb steaks | hot savoury
40 trufflesteak board steak+mush4 | Truffle steak | hot savoury
P40 banquet board steak+grilledlobster+garlicprawns+mush4 | Grand banquet | hot savoury hands?
P41 sundayroast board roastchicken+bakedpotato+garlicgreens | Sunday roast | hot savoury
36 brisket smoker joint+spice4 | Smoked brisket | hot savoury
P42 smokeplatter board brisket+wings+grilledcorn | Smokehouse platter | hot savoury hands?
53 bluesteak board steak+fine2 | Blue cheese steak | hot savoury
44 slowbeef slow meat4+root2+root3 | Slow-cooked beef | hot savoury
55 hambriepie oven pastry+cured1+fine3 | Ham and Brie pie | hot savoury hands? crunchy?
56 smokedribs smoker ribs+sweet3 | Smoked ribs | hot savoury hands
57 smokedcheese smoker gouda | Smoked cheese | hot? cold? savoury hands?
57 smokedduck smoker duck+tea1 | Tea-smoked duck | hot savoury
45 pulledchicken slow chick3+bbqsauce | Pulled chicken | hot savoury
58 beefpie oven pastry+slowbeef | Beef pie | hot savoury hands? crunchy?
59 beefpotato board bakedpotato+slowbeef+milk4 | Beef-loaded potato | hot savoury
59 lambhotpot slow lamb+root4+root2 | Lamb hotpot | hot savoury spoon?
P59 tastingplate board steak+garlicprawns+risotto | Chef's tasting plate | hot savoury
60 moroccan slow thigh+chickpeas+spice4 | Moroccan chicken | hot savoury
60 massaman slow meat4+currypaste+trop4 | Coconut beef curry | hot savoury spoon?
60 cassoulet slow duck+kidney+meat2 | Duck and sausage casserole | hot savoury spoon?
60 cocauvin slow chick2+mush1+meat1+root2 | Chicken, bacon and mushroom casserole | hot savoury
60 lambtagine slow lamb+cinnamon+pomeg | Lamb and pomegranate tagine | hot savoury
60 harvestfeast board roastchicken+honeypumpkin+garlicgreens | Harvest feast | hot savoury
60 festiveturkey board roastturkey+roastparsnips+sausages | Festive turkey dinner | hot savoury
P60 bistrofeast board roastchicken+grilledlobster+gardensalad | The bistro feast | hot savoury
# rice
7 ricebowl pot rice2 | Bowl of rice | hot savoury spoon?
7 curry pot currypaste+root3+root4 | Vegetable curry | hot savoury spoon?
9 chickencurry pot currypaste+chick3+root2 | Chicken curry | hot savoury spoon?
10 curryrice board curry+ricebowl | Curry and rice | hot savoury spoon?
13 chickenrice board ricebowl+grilledchicken+salad3 | Chicken rice bowl | hot savoury spoon?
15 katsu board crispychicken+curry+ricebowl | Chicken katsu curry | hot savoury spoon? crunchy?
17 risotto pot rice2+mush2+milk3 | Mushroom risotto | hot savoury spoon?
19 chickpeacurry pot currypaste+chickpeas+salad4 | Chickpea curry | hot savoury spoon?
20 friedrice wok ricebowl+egg1+peas | Egg fried rice | hot savoury spoon?
20 noodles wok udon+salad5 | Stir-fried noodles | hot savoury
20 stickychicken wok chick3+sweet3+spice2 | Sticky ginger chicken | hot savoury hands? crunchy?
21 specialrice wok ricebowl+fish1+egg1+meat1 | Special fried rice | hot savoury spoon?
21 beefnoodles wok udon+meat4+soy | Beef noodles | hot savoury
21 chowmein wok udon+chick3+root3 | Chicken chow mein | hot savoury
P21 firecracker wok rice4+spice1+soy+sweet3 | Firecracker noodles | hot sweet? savoury
22 dumplings steamer flour2+meat3+spice2 | Steamed dumplings | hot savoury hands?
22 prawnparcels steamer flour2+fish1 | Prawn parcels | hot savoury hands?
22 steambuns steamer dough+sweet1 | Steamed buns | hot sweet? savoury? hands
P22 katsucurry board batteredfish+curry+ricebowl | Crispy fish curry | hot savoury spoon? crunchy?
24 sweetsour wok fish1+fruit5+salad5 | Sweet and sour prawns | hot sweet? savoury
25 coconutcurry pot currypaste+trop4+fish1 | Coconut prawn curry | hot savoury spoon?
26 bibimbap board ricebowl+friedegg+root3+salad3 | Fried egg rice bowl | hot savoury spoon?
P27 burritobowl board ricebowl+guacamole+kidney | Burrito bowl | hot? cold? savoury spoon?
P32 satay grill salad5+root2+nut3 | Vegetable satay | hot savoury hands? crunchy?
P35 biryani clay ricebowl+spice4+chick3 | Biryani | hot savoury spoon?
P38 lobsternoodles wok rice4+fish5+spice2 | Lobster noodles | hot savoury
41 tofustirfry wok tofu+green4+soy | Tofu and broccoli stir-fry | hot savoury
41 spicytofu wok tofu+meat3+spice1 | Spicy tofu and mince | hot savoury spoon?
42 springrolls fryer flour2+root3+mush2 | Spring rolls | hot savoury hands crunchy
43 dumplingplatter board dumplings+prawnparcels+springrolls | Dumpling platter | hot savoury hands? crunchy?
43 saffronrisotto pot rice2+saffron+milk4 | Saffron risotto | hot savoury spoon?
44 nutchicken wok chick3+nut3+root2 | Peanut chicken | hot savoury
45 padthai wok rice4+nut3+trop1+fish1 | Pad Thai | hot savoury crunchy?
46 thaicurry pot currypaste+trop4+chick3 | Thai chicken curry | hot savoury spoon?
46 mangobowl board ricebowl+grilledchicken+trop3 | Mango chicken bowl | hot savoury spoon?
47 porksweetsour wok pork+fruit5+salad5 | Sweet and sour pork | hot savoury sweet?
48 tofucurry pot currypaste+trop4+tofu+green1 | Coconut tofu curry | hot savoury spoon?
49 cashewchicken wok chick3+cashew+soy | Cashew chicken | hot savoury crunchy?
50 crispyduck fryer duck+spice4 | Crispy duck | hot savoury crunchy
50 duckpancakes board softtortilla+crispyduck+salad3 | Crispy duck pancakes | hot savoury hands crunchy?
51 currynaan board curry+naan | Curry and naan | hot savoury hands? spoon?
51 kebabs clay meat4+spice1+salad5 | Spiced beef kebabs | hot savoury hands?
52 curryfeast board chickencurry+naan+yogurt | Chicken curry feast | hot savoury spoon?
55 chorizorice pan ricebowl+cured3+fish1 | Chorizo and prawn rice | hot savoury spoon?
P55 thali board curry+ricebowl+tandoori+salad3 | Curry banquet | hot savoury spoon?
57 oysternoodles wok udon+oyster+soy | Oyster mushroom noodles | hot savoury
58 trufflerisotto pot rice2+mush4+fine4 | Truffle risotto | hot savoury spoon?
59 lambcurry slow lamb+currypaste+yogurt | Lamb curry | hot savoury spoon?
`;
