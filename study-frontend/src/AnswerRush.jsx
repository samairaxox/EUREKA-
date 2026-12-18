import ArcadeArt, { Player } from './games/ArcadeArt';
import { StudyError } from './components/StudyWorkspace';
import { useEffect, useRef, useState } from "react";
import { api } from './api/client';
import "./AnswerRush.css";

const FEEDBACK_TIME = 420;

function fallMs(round, lane) {
  return 1000 * Math.max(2.2, (6.4 - round * .42) * [1.08, .94, 1.16, 1][lane]);
}

export default function AnswerRush() {
  const [topic, setTopic] = useState("");
  const [questions, setQuestions] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [phase, setPhase] = useState("setup");
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [gameOverReason, setGameOverReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const locked = useRef(false);
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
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

  const startGame = async () => {
    if (!topic.trim() || loading || request.current) return;
    request.current = new AbortController();
    setLoading(true);
    setError("");
    try {
      const response = await api.post(`/quiz`, {
        topic: topic.trim(),
        num_questions: 10,
      }, { signal: request.current.signal });
      const generatedQuestions = response.data?.questions;
      if (!Array.isArray(generatedQuestions) || !generatedQuestions.length || generatedQuestions.slice(0, 10).some(q =>
        !q?.question || !Array.isArray(q.options) || q.options.length !== 4 || !q.options.includes(q.answer))) {
        throw new Error("The backend returned no questions. Try another topic.");
      }
      setQuestions(generatedQuestions.slice(0, 10));
      setQuestionIndex(0);
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setQuestionsAnswered(0);
      setSelectedAnswer(null);
      setGameOverReason("");
      setPhase("playing");
    } catch (requestError) {
      setError("Couldn’t load a playable set. Try again or change the topic.");
    } finally {
      request.current = null;
      setLoading(false);
    }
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
    setTopic("");
    setError("");
    setGameOverReason("");
  };

  if (phase === "setup") {
    return (
      <section className="ac-panel rush-start">
        <ArcadeArt id="answer-rush"/>
        <h1>Answer Rush</h1>
        <p className="answer-rush-copy">Ten questions. Four answers. Keep the right bubbles off the ground and your streak alive.</p>
        <div className="field answer-rush-topic-field">
          <label className="field-label" htmlFor="answer-rush-topic">Choose a topic</label>
          <input
            id="answer-rush-topic"
            type="text" maxLength={2000} disabled={loading}
            value={topic}
            placeholder="e.g. Cell Biology, World History..."
            onChange={event => setTopic(event.target.value)}
            onKeyDown={event => event.key === "Enter" && startGame()}
          />
        </div>
        <StudyError>{error}</StudyError>
                <button className="ac-primary" type="button" onClick={startGame} disabled={loading || !topic.trim()}>
          {loading ? <><span className="spin" /> Getting questions...</> : <>Start Game <span aria-hidden="true">→</span></>}
        </button>
      </section>
    );
  }

  if (phase === "game-over") {
    return (
      <section className="ac-panel game-results" aria-label="Answer Rush results">
        <Player/><div className="ac-label">RUN COMPLETE · {topic}</div>
        <h2 className="answer-rush-title">{gameOverReason === "ground" ? "A bubble hit the ground!" : gameOverReason === "wrong" ? "Wrong bubble!" : "Run complete!"}</h2>
        <StudyError>{error}</StudyError>
        <div className="game-results-score"><span>{score}</span> points</div>
        <div className="answer-rush-stats">
          <div className="answer-rush-stat"><strong>{bestStreak}</strong><span>Best streak</span></div>
          <div className="answer-rush-stat"><strong>{questionsAnswered} / {questions.length}</strong><span>Questions answered</span></div>
        </div>
        <div className="game-actions">
          <button className="ac-primary" type="button" onClick={startGame} disabled={loading}>
            {loading ? "Getting questions..." : "Play Again"}
          </button>
          <button className="ac-secondary" type="button" onClick={changeTopic}>Change Topic</button>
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
