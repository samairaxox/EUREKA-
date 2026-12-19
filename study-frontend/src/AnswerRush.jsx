import ArcadeArt, { Player } from './games/ArcadeArt';
import { StudyError } from './components/StudyWorkspace';
import { useEffect, useRef, useState } from "react";
import { RUSH_BANK, RUSH_SUBJECTS } from './games/bank/rush';
import "./AnswerRush.css";

const FEEDBACK_TIME = 420;
const RUN_LENGTH = 12;
const MIXED = 'Mixed';

/** Draws a fresh random run from the offline bank, so every game is different. */
export function buildRushRun(subject, rng = Math.random, length = RUN_LENGTH) {
  const pool = subject === MIXED ? RUSH_BANK : RUSH_BANK.filter(item => item.subject === subject);
  return pool.map(item => [rng(), item]).sort((a, b) => a[0] - b[0]).slice(0, length).map(entry => entry[1])
    .map(item => ({ ...item, options: item.options.map(option => [rng(), option]).sort((a, b) => a[0] - b[0]).map(entry => entry[1]) }));
}

function fallMs(round, lane) {
  return 1000 * Math.max(2.2, (6.4 - round * .42) * [1.08, .94, 1.16, 1][lane]);
}

export default function AnswerRush() {
  const [topic, setTopic] = useState(MIXED);
  const [questions, setQuestions] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [phase, setPhase] = useState("setup");
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [gameOverReason, setGameOverReason] = useState("");
  const [error, setError] = useState("");

  const locked = useRef(false);
  const [remaining, setRemaining] = useState(0);
  const currentQuestion = questions[questionIndex];

  useEffect(() => {
    if (phase !== 'playing') return;
    locked.current = false;
    const lane = currentQuestion.options.indexOf(currentQuestion.answer);
    const duration = fallMs(questionIndex, lane) + lane * 65;
    const end = Date.now() + duration;
    const tick = () => setRemaining(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const clock = setInterval(tick, 100);
    const timeout = setTimeout(() => {
      if (locked.current) return;
      locked.current = true;
      setGameOverReason('ground');
      setPhase('ground-hit-feedback');
    }, duration);
    return () => { clearInterval(clock); clearTimeout(timeout); };
  }, [phase, questionIndex, currentQuestion]);

  const startGame = () => {
    const run = buildRushRun(topic);
    if (!run.length) {
      setError("No questions are available for this subject. Pick another one.");
      return;
    }
    setError("");
    setQuestions(run);
    setQuestionIndex(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setQuestionsAnswered(0);
    setSelectedAnswer(null);
    setGameOverReason("");
    setPhase("playing");
  };

  useEffect(() => {
    if (phase !== "correct-feedback" && phase !== "wrong-feedback" && phase !== "ground-hit-feedback") return undefined;
    const feedbackTimer = window.setTimeout(() => {
      if (phase === "correct-feedback" && questionIndex < questions.length - 1) {
        setQuestionIndex(index => index + 1);
        setSelectedAnswer(null);
        setPhase("playing");
      } else {
        setPhase("game-over");
      }
    }, FEEDBACK_TIME);
    return () => window.clearTimeout(feedbackTimer);
  }, [phase, questionIndex, questions.length]);

  const answerQuestion = (option, optionIndex) => {
    if (phase !== "playing" || locked.current) return;
    locked.current = true;
    const currentQuestion = questions[questionIndex];
    const correct = option === currentQuestion.answer;
    setSelectedAnswer(optionIndex);
    setQuestionsAnswered(count => count + 1);
    if (correct) {
      setScore(points => points + 10);
      setStreak(value => value + 1);
      setBestStreak(value => Math.max(value, streak + 1));
      setPhase("correct-feedback");
    } else {
      setStreak(0);
      setGameOverReason("wrong");
      setPhase("wrong-feedback");
    }
  };

  const changeTopic = () => {
    setPhase("setup");
    setQuestions([]);
    setError("");
    setGameOverReason("");
  };

  if (phase === "setup") {
    return (
      <section className="ac-panel rush-start">
        <ArcadeArt id="answer-rush"/>
        <h1>Answer Rush</h1>
        <p className="answer-rush-copy">Twelve questions. Four answers. Keep the right bubbles off the ground and your streak alive. One wrong bubble ends the run.</p>
        <div className="field answer-rush-topic-field">
          <label className="field-label" htmlFor="answer-rush-topic">Choose a subject</label>
          <select id="answer-rush-topic" value={topic} onChange={event => setTopic(event.target.value)}>
            {[MIXED, ...RUSH_SUBJECTS].map(subject => <option key={subject} value={subject}>{subject}</option>)}
          </select>
        </div>
        <StudyError>{error}</StudyError>
                <button className="ac-primary" type="button" onClick={startGame}>
          Start Game <span aria-hidden="true">→</span>
        </button>
      </section>
    );
  }

  if (phase === "game-over") {
    return (
      <section className="ac-panel ac-results" aria-label="Answer Rush results">
        <Player/><div className="ac-label">RUN COMPLETE · {topic}</div>
        <h2 className="answer-rush-title">{gameOverReason === "ground" ? "A bubble hit the ground!" : gameOverReason === "wrong" ? "Wrong bubble!" : "Run complete!"}</h2>
        <StudyError>{error}</StudyError>
        <div className="ac-results-score"><span>{score}</span> points</div>
        <div className="answer-rush-stats">
          <div className="answer-rush-stat"><strong>{bestStreak}</strong><span>Best streak</span></div>
          <div className="answer-rush-stat"><strong>{questionsAnswered} / {questions.length}</strong><span>Questions answered</span></div>
        </div>
        <div className="ac-actions">
          <button className="ac-primary" type="button" onClick={startGame}>
            Play Again
          </button>
          <button className="ac-secondary" type="button" onClick={changeTopic}>Change Subject</button>
        </div>
      </section>
    );
  }

  if (!currentQuestion) return null;

  return (
    <section className={`ac-panel answer-rush-game${phase === "correct-feedback" ? " is-correct" : ""}${phase === "wrong-feedback" ? " is-wrong" : ""}${phase === "ground-hit-feedback" ? " is-ground-hit" : ""}`} aria-label="Answer Rush game">
      <header className="answer-rush-game-header">
        <div>
          <div className="answer-rush-kicker"><span>⚡</span> ANSWER RUSH</div>

        </div>
        <div className="answer-rush-question-progress">QUESTION <strong>{questionIndex + 1}</strong><span> / {questions.length}</span></div>
        <div className="answer-rush-score-chip"><span>Score</span><strong>{score}</strong></div>
      </header>
      <div key={questionIndex} className="answer-rush-round">
        <h2 className="answer-rush-question">{currentQuestion.question}</h2>
        <div className="answer-rush-meta"><span>STREAK <strong>{streak}</strong></span><strong role="timer">{remaining}s</strong><span role="status">{phase === 'playing' ? 'Catch the answer' : phase === 'correct-feedback' ? '+10 points!' : 'Missed!'}</span></div>
        <div className="answer-rush-bubble-field" aria-label="Falling answer choices">
          {(currentQuestion.options || []).map((option, optionIndex) => {
            const isSelected = optionIndex === selectedAnswer;
            const outcome = phase === "correct-feedback" && isSelected ? " correct" : phase === "wrong-feedback" && isSelected ? " wrong" : phase === "ground-hit-feedback" ? " falling-danger" : "";
            return (
              <button
                type="button"
                className={`answer-rush-option bubble-${String.fromCharCode(97 + optionIndex)}${outcome}`}
                key={`${questionIndex}-${optionIndex}`}
                onClick={() => answerQuestion(option, optionIndex)}
                style={{ animationDuration: fallMs(questionIndex, optionIndex) + 'ms', animationDelay: optionIndex * 65 + 'ms' }}
                disabled={phase !== "playing"}
              >
                <span className="answer-rush-bubble-letter">{String.fromCharCode(65 + optionIndex)}</span>
                <span className="answer-rush-bubble-copy">{option}</span>
                {isSelected && phase === "correct-feedback" && <span className="answer-rush-sparkle" aria-hidden="true">✦ ✧ ✦</span>}
              </button>
            );
          })}
          <div className="answer-rush-ground" aria-hidden="true"><span>GROUND</span></div>
        </div>
      </div>
    </section>
  );
}
