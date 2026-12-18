import PublicHeader, { StartLink } from '../landing/PublicHeader';
import EukiScene from '../components/EukiScene';
import CuriosityIllustration from '../components/CuriosityIllustration';
import { Toolkit, FocusPreview, ArcadePreview } from '../landing/Showcases';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
export default function LandingPage() {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const primaryTo = signedIn ? '/app' : '/signin?mode=register';
  const workspaceState = { from: '/app' };

  return (
    <div className="cc-shell public-club">
      <div className="pub-wrap">
      <PublicHeader signedIn={signedIn}/>
      <main id="content" tabIndex={-1}>
        <section className="pub-hero">
          <div>
            <span className="pub-tag">Your AI study companion</span>
            <h1>Big ideas.<br/>Little <em>Eureka</em><br/>moments.</h1>
            <p>Turn your notes into clear summaries, flashcards and practice quizzes. Find your focus and see what sticks.</p>
            <div className="pub-actions">
              <StartLink signedIn={signedIn}>Build your study space</StartLink>
              <a href="#study-tools">Explore the tools ↓</a>
            </div>
          </div>
          <div className="pub-art" aria-hidden="true"><EukiScene/><CuriosityIllustration kind="flashcards"/><CuriosityIllustration kind="quiz"/></div>
        </section>
        <Toolkit/>
        <FocusPreview/>
        <ArcadePreview/>
        <section className="landing-cta" aria-labelledby="cta-title">
          <div className="cta-decoration" aria-hidden="true">✳</div>
          <p className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
          <h2 id="cta-title" className="cta-title">Ready when<br /><em>you are.</em></h2>
          <Link to={primaryTo} state={signedIn ? workspaceState : undefined} className="hero-primary cta-button">{signedIn ? 'Open your workspace' : 'Get started with EUREKA'} <span aria-hidden="true">↗</span></Link>
        </section>
      </main>

      <footer className="landing-footer"><Link to="/" className="landing-wordmark small">EUREKA<span className="brand-period">.</span></Link><span>Make learning make sense.</span><a href="#hero-title">Back to top ↑</a></footer></div>
    </div>
  );
}
