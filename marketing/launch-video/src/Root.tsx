import { Composition } from "remotion";
import { Checkpoint } from "./Checkpoint";
import { Master } from "./Master";
import { Close } from "./scenes/Close";
import { OpenerReveal } from "./scenes/OpenerReveal";
import { ScoreChapter } from "./scenes/ScoreChapter";
import { StudyChapter } from "./scenes/StudyChapter";
import { SpeedChapter } from "./scenes/SpeedChapter";
import { TutorChapter } from "./scenes/TutorChapter";
import { CHECKPOINT_FRAMES, MASTER_FRAMES, SCENES } from "./timing";
import { FPS, HEIGHT, WIDTH } from "./theme";

const size = { fps: FPS, width: WIDTH, height: HEIGHT };

export const Root = () => (
  <>
    <Composition id="Master" component={Master} durationInFrames={MASTER_FRAMES} defaultProps={{ sfx: true }} {...size} />
    <Composition id="Master-NoSfx" component={Master} durationInFrames={MASTER_FRAMES} defaultProps={{ sfx: false }} {...size} />
    <Composition id="Checkpoint" component={Checkpoint} durationInFrames={CHECKPOINT_FRAMES} {...size} />
    <Composition id="Scene-01-Opener" component={OpenerReveal} durationInFrames={SCENES.openerReveal.duration} {...size} />
    <Composition id="Scene-02-Speed" component={SpeedChapter} durationInFrames={SCENES.speed.duration} {...size} />
    <Composition id="Scene-03-Tutor" component={TutorChapter} durationInFrames={SCENES.tutor.duration} {...size} />
    <Composition id="Scene-04-Score" component={ScoreChapter} durationInFrames={SCENES.score.duration} {...size} />
    <Composition id="Scene-05-Study" component={StudyChapter} durationInFrames={SCENES.study.duration} {...size} />
    <Composition id="Scene-06-Close" component={Close} durationInFrames={SCENES.close.duration} {...size} />
  </>
);
