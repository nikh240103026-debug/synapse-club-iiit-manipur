export default {
  goal: 'By the end you understand what happens inside `fit`, can build it yourself with NumPy, and can compare several model families fairly.',
  steps: {
    choose: [
      'No model is the best for everything. Choose by the kind of data, its amount and what you must explain. Then **start with the simplest candidate**.',
      { table: [['Model', 'Idea', 'Strong when', 'Weak when'],
        ['Linear, logistic regression', 'Weighted sum of the inputs', 'Few rows, explanation needed', 'Curves and combinations'],
        ['k-nearest neighbours', 'Ask the most similar rows', 'Small, few columns', 'Many rows or columns'],
        ['Naive Bayes', 'Multiply the evidence as if it were independent', 'Text, very fast', 'Probabilities are often too extreme'],
        ['Decision tree', 'A chain of yes/no questions', 'You want to read the rules', 'It memorises easily'],
        ['Random forest', 'Many different trees vote', 'Tables, little tuning', 'Large files'],
        ['Gradient boosting', 'Each tree corrects the ones before it', 'Tables, often the top score', 'Needs tuning'],
        ['SVM', 'The widest gap between the classes', 'Medium size, many columns', 'Millions of rows'],
        ['Neural network', 'Layers that learn their own features', 'Images, sound, text, lots of data', 'Small tables']] },
      'For tables with a few thousand rows like ours, linear models and tree ensembles are the natural candidates. For images or text, take a **pretrained** network and adapt it instead of starting from zero.',
      { more: ['Fine-tuning a pretrained model', [
        { steps: ['Take a network trained on a large general dataset.', 'Replace the last layer with one for your classes.', 'Freeze the old layers and train only the new one.', 'If you have enough data, unfreeze the upper layers and continue with a very small step size.'] },
        'For language models, first try a good prompt with examples, then retrieval of your own documents, and only then fine-tuning. The life cycle stays the same: you still need a clear task, a test set and a baseline.',
      ]] },
    ],
    loss: [
      'The **loss** is one number that says how wrong the model is. Training searches for the weights that make it small. For a yes/no question with probabilities we use **log loss**:',
      { math: 'loss = − [ y × log(p) + (1 − y) × log(1 − p) ]' },
      'Here y is what happened (1 = rain) and p is the forecast chance. See how it punishes confident mistakes:',
      { table: [['Forecast', 'It rained', 'It stayed dry'], ['90% rain', '0.11', '2.30'], ['50% rain', '0.69', '0.69'], ['10% rain', '2.30', '0.11'], ['1% rain', '4.61', '0.01']] },
      'A forecast of 1% on a rainy day costs over forty times as much as a forecast of 90%. So the model learns to be careful with extreme statements.',
      { table: [['Task', 'Usual loss', 'Character'], ['Yes or no', 'Log loss (binary cross-entropy)', 'Punishes false confidence'], ['Several classes', 'Cross-entropy', 'The same idea for many classes'], ['Number', 'Squared error', 'Large errors dominate. Predicts the mean'], ['Number with outliers', 'Absolute error, Huber', 'Calmer. Absolute error predicts the median']] },
      { note: 'Loss and metric are different things. The loss must be smooth, so that training can follow its slope. The metric must make sense to people. You train with one and judge with the other.', kind: 'key' },
    ],
    descent: [
      'Imagine standing on a hillside in fog. You feel the slope under your feet and take a step downhill. Then you feel again. That is **gradient descent**. The size of the step is the **learning rate**.',
      { demo: 'descent' },
      'Too small, and you hardly move. Too large, and you jump over the valley, perhaps higher each time. Here is the whole algorithm for logistic regression, in NumPy, on our real training data:',
      { code: 'train-scratch' },
      'The loss starts at 0.6931, which is log(2): the model knows nothing and says 50% for each day. After fifty steps, most of the learning is done. The weights can be read directly: more rain today and more cloud raise the chance for tomorrow.',
      { terms: [['Epoch', 'One pass through all training rows.'], ['Batch', 'The rows used for one step. All rows: steady but slow. Small batches: noisy but quick (stochastic gradient descent).'], ['Momentum, Adam', 'Improvements that remember earlier slopes and adapt the step for each weight.'], ['Backpropagation', 'The chain rule, applied layer by layer from the end. It delivers the slope for each weight in a neural network.']] },
      { more: ['Where the gradient comes from', [
        'The model computes z = w · x + b and p = 1 / (1 + e^(−z)). We want to know how the loss changes when z changes. For log loss, the terms cancel beautifully:',
        { math: 'd loss / d z = p − y        so    d loss / d w = (p − y) × x' },
        'In words: the correction is the size of the error times the input. If the forecast was right, nothing changes. The line `Xt.T @ (p - yt) / len(yt)` is the average of this over all rows. If you set the rate too high in this code, p reaches exactly 0 or 1 and the logarithm breaks. Libraries guard against that.',
      ]] },
    ],
    compare: [
      'Now the libraries do the work. We train four models on the same rows and features, and measure them on the same validation years.',
      { code: 'train-compare' },
      { list: ['**The deep tree** has a perfect 1.000 on the data it has seen and 0.659 on new data. It has memorised 2,551 days. It is worse than the baseline of 0.777.', '**The forest** averages 300 such trees and gets 0.853. Errors that differ from tree to tree cancel out.', '**Logistic regression** reaches 0.850 with 16 numbers.'] },
      'The three good models are practically equal. That is a finding, not a disappointment: the limit here is the information in the data, not the model. A sixteen-number model that ties with a forest is a very attractive model.',
      { note: 'The gap between training and validation score tells you what to do next. Large gap: simplify or get more data. Both scores low: better features or a stronger model.', kind: 'key' },
    ],
    imbalance: [
      'Fraud, disease and machine failures are rare. If 1 in 1,000 payments is fraud, the answer "never" is 99.9% accurate and worthless.',
      { steps: ['**Choose a measure that sees the rare class**: precision, recall, average precision, or cost.', '**Move the threshold.** Often this alone is enough.', '**Give the rare class more weight** with `class_weight="balanced"`.', '**Resample**, only inside the training folds: fewer of the common class, or more of the rare one (SMOTE creates in-between points).', '**Collect more rare cases.** The best remedy and the slowest.'] },
      { note: 'Weighting and resampling change the predicted probabilities. A forecast of 40% then no longer means 40%. If you need true chances, as our farmer does, leave the data alone and move the threshold.', kind: 'trap' },
      'With 29% rainy days our case is mild, and we use only the threshold.',
      { more: ['Weights with numbers', ['`balanced` uses n / (number of classes × rows in the class). With 2,551 training days, of which about 745 are followed by rain, the weights are 2551 / (2 × 745) ≈ 1.71 for rain and 2551 / (2 × 1806) ≈ 0.71 for dry. A mistake on a rainy day then counts about 2.4 times as much.']] },
    ],
    track: [
      'After thirty attempts, nobody remembers which settings gave the good result. Write down each run automatically.',
      { table: [['Record', 'Example'], ['Code', 'Git commit `a1b2c3d`'], ['Data', 'Fingerprint from the collect stage'], ['Settings', 'depth 3, learning rate 0.05, seed 0'], ['Scores', 'Training and validation, all metrics'], ['Artefacts', 'Model file, plots'], ['Reason', '"Does the pressure change help?"']] },
      { text: `import csv, datetime, pathlib

def log_run(name, params, scores, path="runs.csv"):
    row = {"time": datetime.datetime.now().isoformat(timespec="seconds"), "name": name, **params, **scores}
    new = not pathlib.Path(path).exists()
    with open(path, "a", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=row)
        if new:
            writer.writeheader()
        writer.writerow(row)      # keep the same settings in every run, so the columns line up`, lang: 'python', file: 'log_run.py' },
      'A CSV file is enough for the first weeks. For a team, tools such as MLflow or Weights & Biases add tables, plots and stored models.',
      { list: ['Fix the random seed, and repeat important results with several seeds.', 'Change one thing at a time.', 'Record failed attempts too. They save the next person a day.'] },
    ],
  },
  mistakes: [
    ['Starting with the most complicated model', 'Start with one you can explain'],
    ['Looking only at the training score', 'Always show both scores'],
    ['Comparing models on different splits', 'Same rows, same features, same measure'],
    ['Balancing the data before splitting', 'Resample only inside the training folds'],
  ],
  check: ['A simple model is in the comparison', 'I know which loss is used and why', 'All models beat the baseline, or I know why not', 'Training and validation scores stand side by side', 'Rare classes are treated deliberately', 'Each run is recorded'],
  quiz: [
    ['Training score 1.00, validation score 0.66. What do you see?', ['Underfitting', 'Overfitting', 'A perfect model'], 1, 'The model has memorised the examples, including the noise.'],
    ['The loss rises with each step. What do you try first?', ['A smaller learning rate', 'More epochs', 'More layers'], 0, 'The steps jump over the valley. Smaller steps stay inside it.'],
    ['Why is a forecast of 1% on a rainy day so expensive in log loss?', ['It is a rounding error', 'Log loss punishes confident mistakes heavily', 'Rain is rare'], 1, '−log(0.01) is about 4.6, compared with 0.11 for a forecast of 90%.'],
  ],
  read: [['An Introduction to Statistical Learning', 'https://www.statlearning.com/', 'The classic textbook, free as a PDF, with Python'], ['Gradient descent, 3Blue1Brown', 'https://www.3blue1brown.com/lessons/gradient-descent', 'The best pictures of the idea'], ['Choosing the right estimator', 'https://scikit-learn.org/stable/machine_learning_map.html', 'A map of the models in scikit-learn']],
};
