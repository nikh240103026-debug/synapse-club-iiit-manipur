/* The machine learning development life cycle: 4 phases, 12 stages, 6 steps in each.
   The notes for a stage are in src/data/lifecycle/<stage id>.js, with one entry per step id. */

export const PHASES = [
  { id: 'gather', name: 'Define and gather', color: '#ff6f61' },
  { id: 'prepare', name: 'Understand and prepare', color: '#ffc93c' },
  { id: 'build', name: 'Build and prove', color: '#7cc8ff' },
  { id: 'run', name: 'Run and improve', color: '#3ddba4' },
];

const stage = (id, name, phase, blurb, steps) => ({
  id, name, blurb, phase: PHASES[phase], to: `/mldlc/${id}`,
  steps: steps.map(([stepId, stepName, stepBlurb]) => ({ id: stepId, name: stepName, blurb: stepBlurb, to: `/mldlc/${id}#${stepId}` })),
});

export const STAGES = [
  stage('frame', 'Frame the problem', 0, 'Turn a vague wish into a question a model can answer, and agree on what success means.', [
    ['decision', 'Find the decision', 'A prediction is only useful if somebody will act differently because of it.'],
    ['fit', 'Check that ML fits', 'Often a rule or a lookup table is enough. Four questions tell you which.'],
    ['target', 'Define the target', 'Say exactly what is predicted, for whom, and how far ahead.'],
    ['metric', 'Choose the measure', 'Put a cost on each kind of mistake, then pick a metric that respects it.'],
    ['limits', 'List limits and risks', 'Speed, budget, privacy, fairness: the rules the solution must live within.'],
    ['card', 'Write the problem card', 'One page that everyone agrees on before any code is written.'],
  ]),
  stage('collect', 'Collect data', 0, 'Find data that matches the question, get it by script, and record where it came from.', [
    ['sources', 'Find sources', 'Logs, surveys, sensors, open archives: each has its own blind spots.'],
    ['sampling', 'Sample fairly', 'More rows cannot repair a sample that leaves people or seasons out.'],
    ['labels', 'Get labels', 'The answers the model learns from. Bad labels set the limit on quality.'],
    ['gather', 'Gather by script', 'A download you can repeat beats a file somebody emailed you.'],
    ['rights', 'Check permission', 'Licence, consent and privacy, settled before you store anything.'],
    ['record', 'Record the version', 'A fingerprint of the data, so a result can be reproduced later.'],
  ]),
  stage('clean', 'Clean data', 0, 'Find what is wrong, repair it with code, and make sure it cannot come back unnoticed.', [
    ['profile', 'Profile every column', 'Count, minimum, median, maximum: most faults show up in one small table.'],
    ['duplicates', 'Remove duplicates', 'The same event counted twice skews averages and leaks into the test set.'],
    ['units', 'Fix types and units', 'Dates stored as text, Fahrenheit mixed with Celsius.'],
    ['missing', 'Handle missing values', 'First ask why the value is missing. The reason decides the repair.'],
    ['outliers', 'Judge outliers', 'An odd value is either an error or the most interesting row you have.'],
    ['checks', 'Automate the checks', 'Turn every fault you found into a test that runs on new data.'],
  ]),
  stage('explore', 'Explore data', 1, 'Look before you model. Find the patterns, the surprises and the traps.', [
    ['target', 'Look at the target', 'How often does the answer happen? This decides metric, split and baseline.'],
    ['columns', 'Look at each column', 'Shape, spread and skew, one column at a time.'],
    ['time', 'Look across time', 'Eleven years of Imphal rain on one screen. The monsoon jumps out.'],
    ['links', 'Relate columns to the target', 'Which columns carry a signal, and which only look as if they do?'],
    ['traps', 'Search for traps', 'Correlation without cause, mixed groups, and columns that know the answer.'],
    ['findings', 'Write down findings', 'Each finding should change something you do next.'],
  ]),
  stage('features', 'Build features', 1, 'Turn raw columns into inputs that make the pattern easy to learn.', [
    ['timing', 'Respect prediction time', 'A feature may only use what is known when the prediction is made.'],
    ['numbers', 'Shape the numbers', 'Scaling, logs, ratios and differences.'],
    ['categories', 'Encode categories', 'Turn words into numbers without inventing an order.'],
    ['dates', 'Use time and history', 'Put the year on a circle, and give the model a memory.'],
    ['pipeline', 'Build a pipeline', 'Keep preparation and model in one object, so nothing leaks.'],
    ['select', 'Select features', 'Keep what helps on unseen data and drop the rest.'],
  ]),
  stage('split', 'Split and baseline', 1, 'Hold data back for an honest exam, and set the score that must be beaten.', [
    ['sets', 'Make three sets', 'One to learn from, one to choose with, one to be judged by.'],
    ['method', 'Choose how to split', 'Random, by group or by time: copy the way the model will be used.'],
    ['folds', 'Cross-validate', 'Several small exams give a steadier answer than one.'],
    ['leakage', 'Hunt for leakage', 'If the score looks too good, the answer has slipped into the inputs.'],
    ['baseline', 'Set a baseline', 'The simplest forecast that works. Every model must beat it.'],
    ['lock', 'Lock the test set', 'Each look at the test set makes it a little less honest.'],
  ]),
  stage('train', 'Train models', 2, 'See how learning works from the inside, then compare model families fairly.', [
    ['choose', 'Choose a model family', 'Start simple. Pick by data type, size and need for explanation.'],
    ['loss', 'Understand the loss', 'The single number that training tries to make small.'],
    ['descent', 'Watch gradient descent', 'Predict, measure, step downhill, repeat. Try it with your own step size.'],
    ['compare', 'Fit and compare', 'Four models, one table, and a surprise about which one wins.'],
    ['imbalance', 'Deal with rare classes', 'What to do when the thing you care about seldom happens.'],
    ['track', 'Track experiments', 'Record data, code, settings and score for every run.'],
  ]),
  stage('tune', 'Tune and select', 2, 'Find the point between too simple and too complicated, and know when to stop.', [
    ['balance', 'Balance the fit', 'Watch a tree go from guessing to memorising as it grows.'],
    ['knobs', 'Know the knobs', 'The few settings that matter for each kind of model.'],
    ['search', 'Search the settings', 'Random search finds good settings faster than a full grid.'],
    ['regularise', 'Regularise', 'Charge the model a price for being complicated.'],
    ['select', 'Pick the final model', 'When two models tie, take the simpler one.'],
    ['stop', 'Know when to stop', 'Better data usually beats another week of tuning.'],
  ]),
  stage('evaluate', 'Evaluate and explain', 2, 'One honest exam, read from every side: errors, costs, seasons and reasons.', [
    ['final', 'Take the final exam', 'Open the test set once and report a range, not only a number.'],
    ['confusion', 'Read the confusion matrix', 'Move the threshold and watch missed rain turn into false alarms.'],
    ['metrics', 'Choose the right metric', 'Accuracy, precision, recall, F1, ROC AUC: what each one hides.'],
    ['calibration', 'Check calibration', 'When it says 70%, does it rain seven times in ten?'],
    ['slices', 'Test every slice', 'A good average can hide a season where the model barely works.'],
    ['explain', 'Explain the model', 'Which inputs matter, and why this answer for this day?'],
  ]),
  stage('deploy', 'Deploy', 3, 'Move the model from a notebook to a place where people can rely on it.', [
    ['pattern', 'Choose a pattern', 'Overnight batch, live service or on the device. One runs on this page.'],
    ['package', 'Package the model', 'Model, features, threshold and versions travel together.'],
    ['serve', 'Serve predictions', 'A small web service that refuses impossible inputs.'],
    ['test', 'Test the service', 'Prove that the live answer equals the offline answer.'],
    ['release', 'Release gradually', 'Shadow, canary, then everyone, with a way back at each point.'],
    ['document', 'Write the model card', 'What it is for, where it fails, and whom to ask.'],
  ]),
  stage('monitor', 'Monitor', 3, 'Models fail without error messages. Watch the inputs, the outputs and the outcome.', [
    ['layers', 'Watch four layers', 'Service, data, predictions and results: each fails in its own way.'],
    ['inputs', 'Check live inputs', 'A dead sensor that sends zeros can blind a model silently.'],
    ['drift', 'Measure drift', 'Shift a sensor and see how a drift score reacts.'],
    ['quality', 'Measure live quality', 'Join predictions with what really happened, once it is known.'],
    ['alerts', 'Set useful alerts', 'An alert nobody acts on is worse than none.'],
    ['incident', 'Handle an incident', 'Contain, roll back, find the cause, add a check.'],
  ]),
  stage('improve', 'Improve', 3, 'Use what you learned in the real world, and go round again with a better question.', [
    ['diagnose', 'Diagnose before you retrain', 'Retraining on broken data makes the model worse.'],
    ['feedback', 'Collect feedback', 'New labels, corrections and hard cases, without fooling yourself.'],
    ['retrain', 'Retrain on evidence', 'Replay the past to learn how often retraining is worth it.'],
    ['compare', 'Champion against challenger', 'The new model must earn its place on days it has never seen.'],
    ['promote', 'Promote or roll back', 'A registry makes going back a one-line change.'],
    ['restart', 'Start again or retire', 'Return to the question, or switch the model off with care.'],
  ]),
];

export const LIFECYCLE = { to: '/mldlc', label: 'MLDLC', title: 'ML development life cycle', color: '#c0b3ff', on: '#15122e' };
export const stageOf = (id) => STAGES.find((s) => s.id === id);
