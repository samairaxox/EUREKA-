import PublicHeader, { StartLink } from '../landing/PublicHeader';
import EukiScene from '../components/EukiScene';
import CuriosityIllustration from '../components/CuriosityIllustration';
import { Toolkit, FocusPreview, ArcadePreview } from '../landing/Showcases';
import DeskPreview, { PublicFooter } from '../landing/DeskPreview';
import { useAuth } from '../auth/AuthContext';

export default function LandingPage() {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';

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
          <DeskPreview signedIn={signedIn}/>
        </main>
        <PublicFooter/>
      </div>
    </div>
  );
}
