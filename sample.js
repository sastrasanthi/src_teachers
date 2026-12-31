// A small sample lesson, written by hand, so that the page can be shown without using Claude.
const CIRCLE = '```svg\n<svg viewBox="0 0 640 320" xmlns="http://www.w3.org/2000/svg"><rect width="640" height="320" fill="#fff"/><circle cx="320" cy="160" r="120" fill="#ecebfa" stroke="#2f2484" stroke-width="6"/><path d="M200 160H440" stroke="#c3222a" stroke-width="5"/><path d="M320 160L405 75" stroke="#1b1940" stroke-width="5"/><circle cx="320" cy="160" r="7" fill="#1b1940"/><g font-family="Arial" font-size="24" font-weight="bold"><text x="213" y="190" fill="#c3222a">diameter</text><text x="292" y="98" fill="#1b1940">radius</text><text x="452" y="70" fill="#2f2484">circumference</text><text x="326" y="190" fill="#1b1940">O</text></g></svg>\n```';
const SAMPLE = {
f: { cls: '7', board: 'Tamil Nadu State Board', med: 'English', subj: 'Maths', book: 'Samacheer Kalvi textbook, latest edition', chap: 'Measurements', topic: 'Circumference of a circle', school: '', mins: '45' },
M: {
notes: { md: `## Think first
A bicycle wheel turns once. How far does the bicycle move?

## Parts of a circle
- **Centre (O):** the middle point of the circle.
- **Radius (r):** the distance from the centre to the circle.
- **Diameter (d):** the distance across the circle through the centre.

$$d = 2r$$

${CIRCLE}

## Circumference
The **circumference** is the distance around a circle. When we divide the circumference of any circle by its diameter, we get the same number. We call it $\\pi$ (say: pie).

$$C = \\pi d = 2\\pi r$$

We use $\\pi \\approx \\frac{22}{7}$ or $3.14$.

## Worked examples
**Example 1.** Find the circumference of a circle of diameter 14 cm.

$$C = \\pi d = \\frac{22}{7} \\times 14 = 44 \\text{ cm}$$

**Example 2.** Find the circumference of a circle of radius 21 cm.

$$C = 2\\pi r = 2 \\times \\frac{22}{7} \\times 21 = 132 \\text{ cm}$$

## Take care
- Look at whether the question gives the radius or the diameter.
- Write the unit as cm or m, not cm² or m².

## Remember
The circumference is a little more than 3 times the diameter.` },
ppt: { md: `# How far does the wheel go?
- A bicycle wheel turns once
- How far does the bicycle move?
- Guess first. We shall find out today.
Note: Take three or four guesses and write them on the board. Do not give the answer yet.

# Parts of a circle
- **Radius:** centre to the circle
- **Diameter:** across, through the centre
- Diameter = 2 × radius
${CIRCLE}
Note: Ask one student to point to the radius and another to the diameter on a real plate or bangle.

# The special number π
- Measure around a round object
- Divide by its diameter
- The answer is always a little more than 3
Note: Let two groups measure a bangle and a lid with string, and divide. Accept small measuring errors.

# Formula for the circumference
$$C = \\pi d = 2\\pi r$$
- Use π ≈ 22/7 or 3.14
Note: Say it aloud together: circumference equals pi times diameter.

# Worked example
- Diameter = 14 cm
$$C = \\frac{22}{7} \\times 14 = 44 \\text{ cm}$$
Note: Show the cancelling of 7 and 14 step by step on the board.

# Quick check
1. Radius 7 cm. Circumference?
2. Diameter 28 cm. Circumference?
Note: Answers: 44 cm and 88 cm.` },
mcq: { md: `1. The distance around a circle is called its
A) radius
B) diameter
C) circumference
D) centre

2. If the radius is 7 cm, the diameter is
A) 3.5 cm
B) 14 cm
C) 21 cm
D) 49 cm

3. The circumference of a circle of diameter 7 cm is (take $\\pi = \\frac{22}{7}$)
A) 22 cm
B) 44 cm
C) 11 cm
D) 49 cm

4. A wheel has a diameter of 70 cm. In one full turn it moves
A) 70 cm
B) 140 cm
C) 440 cm
D) 220 cm`, ans: `| No. | Answer | Reason |
| --- | --- | --- |
| 1 | C | Circumference means the distance around the circle. |
| 2 | B | Diameter = 2 × 7 = 14 cm. |
| 3 | A | 22/7 × 7 = 22 cm. |
| 4 | D | One turn covers the circumference: 22/7 × 70 = 220 cm. |` },
activity: { md: `## Activity 1: Find π with a string (groups of 4, 20 minutes)
**You need:** string, scale, bangle, bottle lid, plate.

1. Put the string once around the bangle and measure the string.
2. Measure the diameter of the bangle.
3. Divide the first number by the second.
4. Repeat for the lid and the plate.

| Object | Around (cm) | Diameter (cm) | Around ÷ diameter |
| --- | --- | --- | --- |
| Bangle | | | |
| Lid | | | |
| Plate | | | |

**Think:** What do you see in the last column?`, ans: `**Expected result:** each answer in the last column is close to 3.14. Values between 3.0 and 3.3 are fine for string measurement.

**Marks (10):** correct measuring 4, division 3, neat table 2, team work 1.

**Safety:** use steel or plastic bangles, not glass.` },
trigger: { md: `## To open the class
1. Your bicycle wheel turns once. How far do you move?
2. Which is longer: the height of a tumbler or the string that goes once around its rim? Guess before you measure.

## During the class
3. If a circle becomes twice as wide, what happens to the distance around it?

## To close the class
4. How could you find the width of a big tree without cutting it?`, ans: `1. **Idea:** one turn = circumference. Students may say “the width of the wheel”. Ask them to roll a lid and see.
2. **Idea:** for many tumblers the rim is longer. Measure with a string.
3. **Answer:** it also becomes twice as long, because $C = \\pi d$.
4. **Answer:** measure around the tree with a string and divide by 3.14.` },
video: { md: `## Video plan
Length: about 2 minutes. 4 scenes. Voice: clear and slow.

| Scene | On the screen | Voice |
| --- | --- | --- |
| 1 (20 s) | A bicycle wheel rolls one turn and leaves a line on the road | When a wheel turns once, how far does the bicycle move? Let us find out. |
| 2 (30 s) | A circle is drawn. The diameter appears in red | This line across the centre is the diameter. The distance around is the circumference. |
| 3 (35 s) | The circle opens into a straight line. Three diameters fit along it, with a small piece left | The circumference is a little more than three diameters. This number is called pi. |
| 4 (35 s) | C = π × d, then 22/7 × 14 = 44 cm | For a diameter of fourteen centimetres, the circumference is forty-four centimetres. |` },
cards: { md: `| Front | Back |
| --- | --- |
| What is the circumference? | The distance around a circle |
| Diameter = ? | 2 × radius |
| Formula for the circumference | $C = \\pi d$ or $C = 2\\pi r$ |
| Two values that we use for π | 22/7 and 3.14 |
| Radius 7 cm. Circumference? | 44 cm |
| Unit of the circumference | cm or m, not cm² |` },
cheat: { md: `## Formulas
| Find | Formula |
| --- | --- |
| Diameter | $d = 2r$ |
| Circumference from the diameter | $C = \\pi d$ |
| Circumference from the radius | $C = 2\\pi r$ |

## Steps
[[Read r or d -> Choose the formula -> Put the values -> Write the unit]]

## Common mistakes
- Using the radius in $\\pi d$
- Writing cm² for a length

## Easy to remember
Around a circle is **a little more than 3 diameters**.` } } };
