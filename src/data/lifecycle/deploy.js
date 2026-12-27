export default {
  goal: 'By the end you can choose how predictions reach people, wrap a model in a tested service and release it without risking everyone at once.',
  steps: {
    pattern: [
      'A model in a notebook helps nobody. First decide **when** and **where** the prediction is computed.',
      { table: [['Pattern', 'How it works', 'Good for', 'Price'],
        ['Batch', 'Compute all answers at night and store them', 'Daily forecasts, recommendations', 'Answers can be old'],
        ['Online', 'Compute on request through an API', 'Fraud, search, chat', 'Must be fast and always available'],
        ['Streaming', 'Compute on each event', 'Sensors, monitoring', 'Most complicated'],
        ['On the device', 'The model is inside the app or web page', 'No internet, private data', 'Small model, updates are slow']] },
      'Our model has only sixteen numbers, so it can run on the device. **It is running on this page right now**, without a server. Set a day and read the chance of rain:',
      { demo: 'live' },
      'For the farmer, batch would also do: one calculation each evening, one message to the phone. Choose the simplest pattern that meets the need.',
    ],
    package: [
      'A model file alone is not enough. To give the same answer later, you also need the feature code, the order of the columns, the threshold and the library versions.',
      { code: 'deploy-save' },
      { note: 'Open `joblib` and `pickle` files only from sources you trust. Loading one can run any code. For exchange with others, formats such as ONNX or skops are safer.', kind: 'trap' },
      'Pin the versions, so the same environment can be built everywhere:',
      { text: `fastapi==0.143.0
joblib
pandas==2.3.0
scikit-learn==1.7.2
uvicorn==0.54.0`, file: 'requirements.txt' },
      { text: `FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py rain_features.py rain-v1.joblib ./
USER nobody
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]`, file: 'Dockerfile' },
      'A **container** packs the operating system layer, Python, libraries and model into one image. It starts the same way on your laptop and on a server. We have not built this image for the notes. All the Python code was run.',
    ],
    serve: [
      'The service accepts seven days of weather and returns a chance. The important line is the import: it uses **the same** `make_features` as the training.',
      { code: 'deploy-api', file: 'app.py' },
      { text: `uvicorn app:app --reload        # start it, then open http://127.0.0.1:8000/docs`, lang: 'bash', file: 'terminal' },
      'The `Day` class is the guard at the door. A humidity of 180% is refused with a clear message instead of producing a plausible but wrong forecast.',
      { fig: 'skew', caption: 'Two versions of the feature code drift apart sooner or later. One shared version cannot.' },
      { note: 'A catch in our own project: ERA5 values are published with a delay of about five days. This evening, today\'s ERA5 value does not exist yet. A live service would need another source, such as a station or a forecast service, and its values differ a little. The model would first have to be tested on exactly that source. Look for this kind of gap on day one.', kind: 'trap' },
    ],
    test: [
      'Ordinary software is tested for right and wrong. A model also needs tests for sensible behaviour.',
      { code: 'deploy-test', file: 'test_app.py' },
      { table: [['Test', 'Question'], ['Same answer', 'Does the service match the offline model on the same day?'], ['Direction', 'Is a monsoon week wetter than a winter week?'], ['Invariance', 'Does something irrelevant leave the answer unchanged?'], ['Bad input', 'Is nonsense refused politely?'], ['Load', 'How long do 100 requests at once take?'], ['Failure', 'What do users see if the model is missing?']] },
      'The first test is the most valuable one. It catches the most common fault in deployed models: training and serving calculate a feature slightly differently.',
      { note: 'Run the tests automatically on each push, for example with GitHub Actions. No green tick, no release.', kind: 'key' },
    ],
    release: [
      'Even a well-tested model can fail in reality. So let it reach people step by step.',
      { fig: 'rollout', caption: 'The share of people who receive answers from the new model. At each step you can go back.' },
      { table: [['Method', 'How', 'Shows you'], ['Shadow', 'The new model calculates along, nobody sees it', 'Errors and speed, without risk'], ['Canary', '5% of requests go to the new model', 'Problems, while few people are affected'], ['A/B test', 'Two random groups at the same time', 'Whether the result for people is better'], ['Blue-green', 'Two complete systems and a switch', 'A quick way back']] },
      { steps: ['Fix in advance which numbers must hold, such as errors, response time and cost.', 'Watch them at each step for long enough to include the quiet hours and the busy ones.', 'Prepare the way back and practise it once.', 'Have a **fallback**: if the model fails, show the average for the month.'] },
    ],
    document: [
      'The person who uses the model was not in the room when you built it. A **model card** tells them what they need to know, on one page.',
      { text: `# Rain tomorrow, Imphal (rain-v1)

Purpose        Helps decide whether to cover drying crops tonight.
Not for        Floods, storms, other districts, crop insurance.
Data           ERA5 daily weather, 2015 to 2023, one grid cell (CC BY 4.0).
Model          Logistic regression, 15 features.
Tested on      2024 and 2025: ROC AUC 0.90 (0.86 to 0.93), Brier 0.116.
Threshold      20%, because missed rain was set to cost 4 times a false alarm.
Weak spots     Monsoon: warns almost daily. Winter: too few cases to judge.
Known limits   Area averages, not a local rain gauge. ERA5 arrives days late.
Fallback       Average for the month.
Owner          One named person, with a way to reach them.`, file: 'MODEL_CARD.md' },
      'The section on weak spots is what makes the card trustworthy. A card without weaknesses was not written carefully.',
      { note: 'You can give your college project the same card. It answers most of the questions that an examiner or an interviewer will ask.', kind: 'key' },
    ],
  },
  mistakes: [
    ['Rewriting the features for the service', 'Import the same function'],
    ['Saving only the model file', 'Include versions, features and threshold'],
    ['Switching everyone at once', 'Shadow, canary, then all'],
    ['No plan for failure', 'A simple fallback answer, tested'],
  ],
  check: ['The pattern fits the moment of decision', 'Everything needed is in one package', 'Bad inputs are refused', 'A test compares service and offline model', 'The release has steps and a way back', 'The model card names the weak spots'],
  quiz: [
    ['Forecasts are needed once each evening for 200 villages. Which pattern is simplest?', ['Streaming', 'Batch', 'Online with ten servers'], 1, 'Compute 200 answers once, store them and send them.'],
    ['Offline 0.90, live 0.71, no error messages. What do you check first?', ['Whether live features are calculated in the same way', 'The colour of the app', 'A deeper network'], 0, 'Training-serving skew is the classic cause. Compare the features for one real case.'],
    ['What does a shadow release show?', ['Whether users like it', 'How the new model behaves on real inputs, without anyone being affected', 'How much it earns'], 1, 'Its answers are recorded and not shown. For the effect on people you need an A/B test.'],
  ],
  read: [['FastAPI tutorial', 'https://fastapi.tiangolo.com/tutorial/', 'Build your first service in an hour'], ['Model Cards for Model Reporting', 'https://arxiv.org/abs/1810.03993', 'The paper that introduced the idea'], ['Full Stack Deep Learning', 'https://fullstackdeeplearning.com/', 'Free course from model to product']],
};
