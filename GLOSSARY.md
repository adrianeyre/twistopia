# Twistopia

The language of Twistopia, a browser-based theme park game in which a park is built from above and explored on foot.

## Language

### People

**Player**:
The human playing the game.
_Avoid_: User, visitor, guest

**Avatar**:
The character a Player controls while walking around a park.
_Avoid_: Visitor, player character

**Visitor**:
A simulated guest who comes to the park, spends money and has needs. Never controlled by a Player.
_Avoid_: Guest, customer, peep

**Staff**:
The people whom the Player hires: mechanics, cleaners and entertainers. Never Visitors.
_Avoid_: Workers, employees

**Entertainer**:
A member of Staff who cheers Visitors up. Each one plays one of 20 parts, such as a clown or a pirate, with a costume of its own.
_Avoid_: Mascot, performer

**Need**:
Hunger, thirst, tiredness, nausea or wanting the toilet. A Visitor's needs grow, and Stalls and Facilities meet them.

**Thought**:
A short sentence in a Visitor's own words, about what pleased or annoyed them.
_Avoid_: Complaint, review

### Attractions

**Ride**:
An attraction with an entrance, an exit, a capacity and an experience that an Avatar can take part in. Includes walk-throughs, shows and play areas.
_Avoid_: Attraction

**Coaster**:
A Ride built from track pieces.
_Avoid_: Rollercoaster (in internal language)

**Stall**:
A place that sells goods or a game to Visitors and Avatars. Never a Ride.
_Avoid_: Shop, vendor

**Facility**:
A park amenity that serves Visitors' needs, such as a toilet or bench. Never a Ride or a Stall.
_Avoid_: Amenity

**Ride engine**:
The shared motion type that a group of Rides is built on, such as carousels or pendulums.
_Avoid_: Ride type, ride category

**Blueprint**:
A Coaster design that can be placed in any park. Some are supplied, and the Player can save more. Changing a placed Coaster never changes its Blueprint.
_Avoid_: Template, prebuilt coaster

**Coaster style**:
The kind of track, supports and train that a Coaster has: wooden, steel, launched, mine train, junior, inverted, water, flying, spinning or indoor.
_Avoid_: Coaster type, Coaster family

**Start building**:
The building over a Coaster's station. The Player can choose one that comes from another Coaster.
_Avoid_: Station house

**Scene**:
A tunnel or a piece of theming that a Coaster's train or a dark ride's cars go past or through.
_Avoid_: Set piece, show scene

**Walk-through**:
A Ride that people go round on foot. The Avatar walks freely inside it until the Player leaves.

**Route**:
The way that a transport Ride's trains or chairs go round the park. The Player can draw it. A Coaster has track instead.
_Avoid_: Line, course

**Queue line**:
The kind of path where Visitors and the Avatar wait for a Ride. It leads to the Ride's entrance.
_Avoid_: Queue path, line-up

**Bridge**, **Underpass**:
A path that goes over or under a track, with a slope at each end. The two together are called crossings in the code.
_Avoid_: Overpass, tunnel (which is a Scene, or land that has been dug through)

**Test run**:
A trial run without Visitors that a Coaster must pass before it can open.

**Fast pass**:
Something that a Visitor may buy for the day, to go ahead of others in every queue. The Player decides whether to sell it.
_Avoid_: Priority ticket, queue jump

**Ratings**:
The scores from 0 to 10 for a Ride's excitement, intensity and nausea. A Coaster's come from its test run.
_Avoid_: Stats

**Inversion**:
A track piece that takes the train upside down, such as a loop.

**Reliability**:
How unlikely a Ride is to break down, from 0% to 100%. It falls with age and use, and inspections restore it.
_Avoid_: Condition, health

### The park

**Scenery**:
Things that only decorate the park or light it, such as trees, fences and lamps.

**Plot**:
A square of land, 32 tiles wide, that the Player owns or can buy. A new park has four, and there are 16 in all.
_Avoid_: Lot, parcel

**Zone**:
An area of the park that the Player has given a theme.
_Avoid_: Area, land, region

**Theme**:
A look shared by things that belong together. A zone's theme covers its paths, fences, lamps and scenery, and a Coaster's covers its train, station, track colours and scenes.
_Avoid_: Skin, style

**Event**:
Halloween or Christmas, when the whole park is decorated and more Visitors come. It never changes anything that the Player built.
_Avoid_: Holiday, season (which means a time of year)

**Display**:
One night's fireworks, from every firework battery in the park.
_Avoid_: Show (which means a Ride with an audience)

**Level**:
One step of height, which is one metre. Land, paths and buildings are all at whole levels.
_Avoid_: Height, storey

### Playing

**Sandbox**:
The mode in which everything is unlocked and a park can never fail.
_Avoid_: Free play, creative mode

**Career**:
The mode that starts small, unlocks more through research, and can fail.
_Avoid_: Campaign, story mode

**Challenge**:
The mode in which the Player picks a scenario, and wins it or loses it.
_Avoid_: Mission, level

**Scenario**:
One Challenge to play: a starting park, its goals, a budget and a time limit.
_Avoid_: Mission, map

**Goal**:
One thing that must be true to win a scenario, such as a number of Visitors. All of a scenario's goals must be met at the same time.
_Avoid_: Objective, target

**Guide**:
The steps that teach a new Player. Each one ends when the Player does it.
_Avoid_: Tutorial

**Mini-game**:
A game that the Player plays as the Avatar for a score: Hook-a-Duck, the Shooting Gallery or the Dodgems.
_Avoid_: Challenge

**Gentle game**:
A mini-game without a clock, with slower targets and nothing to lose.
_Avoid_: Easy mode

**Carried item**:
Something from a Stall that a Visitor or the Avatar holds, wears or tows on a string.
_Avoid_: Inventory, product (which means what a Stall sells)

**Research**:
Monthly spending that unlocks Rides, Stalls, Facilities and track pieces in Career.
_Avoid_: Tech tree, upgrades

**Build view**:
The view from above in which a Player designs and manages the park.
_Avoid_: Edit mode, management mode

**Cursor**:
The tile that the arrow keys aim at in build view. The mouse has a pointer instead.
_Avoid_: Pointer, selection

**Explore mode**:
The view from inside the park, in which the Player controls an Avatar. The park keeps running.
_Avoid_: Visitor mode, walk mode

**Photo mode**:
A camera that the Player can fly anywhere near the park, with the menus out of the way.
_Avoid_: Free camera

**Ride picture**:
A picture of the Avatar, taken from beside the seat during a ride. It is never uploaded.
_Avoid_: Snapshot (which means what the simulation tells the page)

**Stick**:
The round control that a thumb moves on a touch screen. A gamepad has sticks as well.
_Avoid_: Joystick

**Subtitle**:
Words on the screen for an important sound.

**Panel**:
A group of buttons on the screen during the game, which the Player can move and hide.
_Avoid_: Toolbar, widget

**Park file**:
An exported copy of a park that can be backed up or given to another Player.
_Avoid_: Save (which means the copy kept in the browser)
