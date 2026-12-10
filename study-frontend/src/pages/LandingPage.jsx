import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AGENTS } from '../landing/agentData';
import ToolArtwork from '../components/ToolArtwork';

const FOCUS_DURATIONS = [25, 45, 60];

export default function LandingPage() {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const primaryTo = signedIn ? '/welcome' : '/signin?mode=register';
  const workspaceState = { from: '/app' };
  const [duration, setDuration] = useState(25);

  return (
    <div className="landing">
      <header className="landing-nav">
        <Link to="/" className="landing-wordmark" aria-label="EUREKA home">EUREKA<span className="brand-period">.</span></Link>
        <nav className="landing-nav-links" aria-label="Primary">
          <a href="#study-tools">Study tools</a>
          <a href="#focus">Focus mode</a>
        </nav>
        <Link to={signedIn ? '/app' : '/signin'} state={signedIn ? workspaceState : undefined} className="landing-nav-cta">
          {signedIn ? 'Open workspace' : 'Sign in'} <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <main>
        <section className="landing-hero" aria-labelledby="hero-title">
          <div className="hero-ambient hero-ambient-one" aria-hidden="true" />
          <div className="hero-ambient hero-ambient-two" aria-hidden="true" />
          <div className="hero-layout">
            <div className="hero-copy">
              <p className="eyebrow"><span className="eyebrow-mark" /> YOUR AI STUDY COMPANION</p>
              <h1 id="hero-title" className="hero-wordmark">Make learning<br /><em>make sense.</em></h1>
              <p className="hero-tagline">A calmer, clearer place to understand your notes, practise what you know, and keep your study rhythm.</p>
              <div className="hero-actions">
                <Link to={primaryTo} state={signedIn ? workspaceState : undefined} className="hero-primary">
                  {signedIn ? 'Go to your study space' : 'Build your study space'} <span aria-hidden="true">↗</span>
                </Link>
                <a href="#study-tools" className="hero-secondary">Explore the tools <span aria-hidden="true">↓</span></a>
              </div>
              <div className="hero-proof" aria-label="Six focused tools for your study routine">
                <div className="hero-proof-avatars" aria-hidden="true"><span>✦</span><span>⌁</span><span>↗</span></div>
                <p><strong>One study space.</strong><br />Six focused tools, built around how you learn.</p>
              </div>
            </div>

            <div className="hero-still-life" aria-label="A preview of a EUREKA study session">
              <div className="hero-rhythm-orbit" aria-hidden="true" />
              <div className="hero-rhythm-card">
                <div className="hero-rhythm-top"><span>YOUR STUDY RHYTHM</span><span><i /> READY WHEN YOU ARE</span></div>
                <h2>One step at a time.</h2>
                <p className="hero-rhythm-subtitle">A little structure for whatever you’re learning.</p>
                <div className="hero-rhythm-steps">
                  <div><span>01</span><strong>Get the key ideas</strong><small>SUMMARIZE</small></div>
                  <div><span>02</span><strong>See what you know</strong><small>PRACTISE</small></div>
                  <div><span>03</span><strong>Make it stick</strong><small>REVIEW</small></div>
                </div>
                <div className="hero-rhythm-bottom"><span><i /> YOUR PACE, YOUR PROGRESS</span><b>01 — 03</b></div>
              </div>
            </div>
          </div>
          <a className="hero-scroll-cue" href="#study-tools" aria-label="Scroll to study tools"><span /> SCROLL TO EXPLORE</a>
        </section>

        <section id="study-tools" className="landing-section landing-tools" aria-labelledby="agents-title">
          <div className="section-heading-row">
            <div><p className="eyebrow">A TOOL FOR EVERY KIND OF STUDY</p><h2 id="agents-title" className="section-title">Study exactly what you need<span className="brand-period">.</span></h2></div>
            <p className="section-intro">From first read to final review, choose a tool that fits the way you like to learn.</p>
          </div>
          <div className="landing-tool-grid">
            {AGENTS.map(agent => (
              <Link key={agent.id} className={`landing-tool-card${agent.id === 'rag' ? ' is-document' : ''}`} to={`/app?tool=${agent.id}`}>
                <div className="landing-tool-copy">
                  <span className="landing-tool-symbol" aria-hidden="true"><i /><i /></span>
                  <span className="tool-category">{agent.role}</span>
                  <h3>{agent.name}</h3>
                  <p>{agent.description}</p>
                  <span className="tool-feature-action">Open {agent.name}<b aria-hidden="true">↗</b></span>
                </div>
                <ToolArtwork kind={agent.id} />
              </Link>
            ))}
          </div>
          <div className="landing-tools-footer"><span>Made for the moments between “I don’t get it” and “I’ve got this.”</span><span aria-hidden="true">✳</span></div>
        </section>

        <section id="focus" className="focus-showcase" aria-labelledby="focus-title">
          <div className="focus-showcase-inner">
          <div className="focus-showcase-copy">
            <p className="eyebrow">A LITTLE SPACE TO THINK</p>
            <h2 id="focus-title" className="section-title">Make room for<br /><em>deep work.</em></h2>
            <p className="section-body">Step away from the noise with a timed focus session. Choose a length, settle in, and let the countdown hold your attention for a while.</p>
            <Link to={primaryTo} state={signedIn ? workspaceState : undefined} className="focus-text-link">{signedIn ? 'Start a focus session' : 'Create your study space'} <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="focus-preview-card">
            <div className="focus-preview-heading"><span>FOCUS SESSION</span><span className="focus-preview-spark">✧</span></div>
            <div className="focus-preview-clock" aria-live="polite"><span>{duration}</span><small>MIN</small></div>
            <p className="focus-preview-caption">A quiet pocket of time, just for you.</p>
            <div className="focus-preview-options" role="group" aria-label="Preview session length">
              {FOCUS_DURATIONS.map(option => <button key={option} type="button" className={duration === option ? 'is-selected' : ''} aria-pressed={duration === option} onClick={() => setDuration(option)}>{option}<small>min</small></button>)}
            </div>
            <Link to={primaryTo} state={signedIn ? workspaceState : undefined} className="focus-preview-cta">{signedIn ? 'Open focus mode' : 'Get started'} <span>↗</span></Link>
            <div className="focus-preview-decoration" aria-hidden="true"><i /><i /><i /></div>
          </div>
          </div>
        </section>

        <section className="landing-cta" aria-labelledby="cta-title">
          <div className="cta-decoration" aria-hidden="true">✳</div>
          <p className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
          <h2 id="cta-title" className="cta-title">Ready when<br /><em>you are.</em></h2>
          <Link to={primaryTo} state={signedIn ? workspaceState : undefined} className="hero-primary cta-button">{signedIn ? 'Open your workspace' : 'Get started with EUREKA'} <span aria-hidden="true">↗</span></Link>
        </section>
      </main>

      <footer className="landing-footer"><Link to="/" className="landing-wordmark small">EUREKA<span className="brand-period">.</span></Link><span>Make learning make sense.</span><a href="#hero-title">Back to top ↑</a></footer>
    </div>
  );
}
