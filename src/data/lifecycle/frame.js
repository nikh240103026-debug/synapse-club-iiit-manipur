export default {
  goal: 'By the end you can take a request such as "use AI to help farmers" and turn it into a precise prediction task with a target, a measure and a limit.',
  steps: {
    decision: [
      'Most failed projects do not fail at the model. They fail because nobody could say what would change once the prediction existed. So start from the **decision**, and work back to the prediction.',
      'Our example runs through all twelve stages. A farmer near Imphal dries harvested rice in the open. Every evening the farmer decides whether to cover it. If we could say how likely rain is tomorrow, that decision would improve.',
      { flow: [['Person', 'A farmer drying rice'], ['Decision', 'Cover the crop tonight?'], ['Prediction', 'Chance of rain tomorrow'], ['Action', 'Cover it above an agreed chance'], ['Result', 'Less spoiled rice, less wasted work']] },
      'Ask these questions and write down the answers in the words the person used:',
      { list: ['Who decides, and how do they decide today?', 'When must they decide? A forecast that arrives after the decision is worth nothing.', 'What will they do differently for a high and for a low prediction?', 'What happens when the prediction is wrong in each direction?'] },
      { note: 'If the action is the same whatever the model says, stop. You need a report or a chart, not a model.', kind: 'key' },
    ],
    fit: [
      'Machine learning finds a rule from examples. That is the right tool when a pattern exists, the rule is too messy to write by hand, there are enough examples, and occasional mistakes are acceptable. If one of these is missing, something simpler will serve better.',
      { demo: 'fit' },
      { table: [['Situation', 'Better choice', 'Why'],
        ['Mess fee including tax', 'A formula', 'The rule is known exactly'],
        ['Does this roll number exist?', 'A database lookup', 'Nothing to predict'],
        ['Which hostel used the most power last month?', 'A query and a chart', 'It already happened'],
        ['Is this message spam?', 'Machine learning', 'Clear pattern, no complete rule, many examples'],
        ['Will it rain tomorrow?', 'Machine learning or a physical model', 'Past patterns help, and nobody expects perfection']] },
      { more: ['Kinds of learning task', [
        { table: [['Task', 'The answer is', 'Example'],
          ['Binary classification', 'Yes or no', 'Rain tomorrow?'],
          ['Multi-class classification', 'One of several names', 'Which crop disease is this?'],
          ['Regression', 'A number', 'How many millimetres will fall?'],
          ['Ranking', 'An order', 'Which papers should I read first?'],
          ['Clustering', 'Groups that nobody named beforehand', 'Which days have similar weather?'],
          ['Generation', 'New text, image or sound', 'Write a summary of these notes'],
          ['Reinforcement learning', 'A sequence of actions', 'How should a robot walk?']] },
        'The same wish can often be framed in several ways. "How much will it rain?" is harder than "will it rain?", and the farmer only needs the second. Choose the easiest framing that still supports the decision.',
      ]] },
    ],
    target: [
      'The **target** (or label) is the exact quantity the model predicts. "Bad weather" is not a target. A target needs four parts: the thing, the unit it is predicted for, the horizon, and the rule that turns raw data into an answer.',
      { table: [['Part', 'Our choice'], ['Thing', 'A rainy day'], ['Unit', 'One day, one place (Imphal)'], ['Horizon', 'Tomorrow, predicted this evening'], ['Rule', '1 if at least 2.5 mm falls, otherwise 0']] },
      'Why 2.5 mm? The India Meteorological Department counts a day as rainy from 2.5 mm. Using a known definition makes the result comparable and saves an argument later. A drizzle of 0.2 mm would not spoil the rice, so counting it would train the model on the wrong question.',
      { note: 'Beware of **proxies**. "Clicked the video" is easy to measure, but it is not the same as "learned something". A model optimises what you measure, not what you meant.', kind: 'trap' },
      { more: ['Test a target definition', [
        { steps: ['Take ten real examples and label them by hand using only your written rule.', 'Ask a friend to do the same without talking to you.', 'Compare. Each disagreement is a hole in the definition. Fix the wording, not the friend.'] },
      ]] },
    ],
    metric: [
      'A **metric** turns "good" into a number. Before choosing one, ask what each mistake costs. Our model can be wrong in two ways:',
      { table: [['', 'It rains', 'It stays dry'], ['Crop covered', 'Saved', 'False alarm: some wasted work (cost 1)'], ['Crop open', 'Missed rain: part of the crop is lost (cost 4)', 'Fine']] },
      'The costs 1 and 4 are our assumption for this example. In a real project the person affected sets them. From them follows the **threshold**, the chance of rain above which covering is worth it:',
      { math: 'act when  p × cost of missing  >  (1 − p) × cost of a false alarm' },
      { code: 'frame-cost' },
      'This is worth a second look: because missing rain costs four times as much, we should act at a 20% chance, not at 50%. The usual default of 0.5 is only right when both mistakes cost the same.',
      'You need three levels of measurement:',
      { terms: [['Outcome metric', 'What the person cares about: kilograms of rice saved.'], ['Model metric', 'What you can compute on data: total cost of mistakes, or the Brier score (the average squared gap between forecast and outcome).'], ['Guardrail', 'What must not get worse: the answer arrives before 6 pm, and the false alarms stay few enough that people keep trusting it.']] },
    ],
    limits: [
      'Limits shape the solution as much as the data does. Collect them now, since they rule out whole families of models.',
      { table: [['Limit', 'Question to ask', 'In our example'],
        ['Time to answer', 'Milliseconds, seconds or overnight?', 'Once each evening, so overnight is fine'],
        ['Place', 'Server, phone or a device without internet?', 'A phone with a weak signal'],
        ['Money', 'What may it cost per month?', 'Close to nothing'],
        ['Explanation', 'Must someone be told why?', 'Helpful, not required by law'],
        ['Privacy', 'Is there personal data?', 'No, only weather'],
        ['Harm', 'Who is hurt by an error, and can it be undone?', 'A lost harvest cannot be undone']] },
      'For decisions about people, such as admission, loans or health, add more care: which groups could be treated worse, how somebody can object, and which human has the final say. If you cannot answer, the project is not ready to be automated.',
      { note: 'Do a **pre-mortem**: imagine it is one year later and the project has failed. Everyone writes down why. The list you get is your risk list.', kind: 'key' },
    ],
    card: [
      'Finish with one page. It takes an hour and saves weeks, because it shows disagreement while it is still cheap.',
      { text: `project: Rain tomorrow, Imphal
decision: Cover the drying rice tonight, or not
user: Farmer, every evening before 6 pm
target: 1 if at least 2.5 mm of rain falls tomorrow, otherwise 0
inputs_known_at_prediction_time: today's weather and earlier days
baseline: the usual share of rainy days in that month
success:
  metric: total cost (missed rain = 4, false alarm = 1)
  goal: clearly below the cost of always covering
guardrails:
  - no season may do worse than the baseline
  - answers arrive before 6 pm
out_of_scope: storms, floods, hail, any other district
owner: one named person`, file: 'problem-card.yaml' },
      'Read it aloud to someone outside the team. If they can explain the project back to you, the framing is done. Expect to edit the card later: when exploration shows that the data cannot answer the question, you come back here. That is the cycle working, not a failure.',
    ],
  },
  mistakes: [
    ['Starting with "let us use deep learning"', 'Start with the decision and let the tool follow'],
    ['A target nobody can compute from the data', 'Label ten examples by hand first'],
    ['Accuracy as the goal because it is familiar', 'Put a cost on each mistake'],
    ['Promising a number before seeing data', 'Promise to beat a named baseline'],
  ],
  check: ['I can name the person and the decision', 'The target has a thing, a unit, a horizon and a rule', 'Both kinds of mistake have a cost', 'A baseline is written down', 'Limits and risks are listed', 'Somebody outside the team understood the card'],
  quiz: [
    ['Missing a disease costs 9 times as much as a needless second test. Above which probability should you order the test?', ['50%', '10%', '90%'], 1, 'Threshold = 1 / (1 + 9) = 10%. The more a miss costs, the earlier you act.'],
    ['Which of these is a complete target?', ['Student success', 'Whether a student will like the course', 'Whether a student enrolled today passes the end-semester exam with at least 40 marks'], 2, 'It has a unit, a horizon and a rule that anyone can compute.'],
    ['The rule for a hostel fee is known exactly. What should you build?', ['A regression model', 'A formula', 'A neural network'], 1, 'Learning a rule you already know only adds errors.'],
  ],
  read: [['Rules of Machine Learning', 'https://developers.google.com/machine-learning/guides/rules-of-ml', 'Google engineers on when to use ML and when to wait'], ['Introduction to ML problem framing', 'https://developers.google.com/machine-learning/problem-framing', 'A short free course on this stage']],
};
