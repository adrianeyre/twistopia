import { fullIcon } from './artwork.ts';

/** The page that is photographed for link previews, at 1200 by 630. */
export const sharePage = (photograph: string): string => `<!doctype html>
<style>
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative;
    font-family: ui-rounded, 'Avenir Next', 'Segoe UI', system-ui, sans-serif; color: #fff; }
  .photo { position: absolute; inset: 0; width: 1200px; height: 750px; object-fit: cover;
    object-position: center top; transform: translate(170px, -10px) scale(1.05); }
  .shade { position: absolute; inset: 0; background: linear-gradient(90deg, #0f2c49 0%, #0f2c49 36%,
    rgb(15 44 73 / 82%) 48%, rgb(15 44 73 / 0%) 70%); }
  .words { position: absolute; left: 64px; top: 0; height: 630px; width: 520px; display: flex;
    flex-direction: column; justify-content: center; }
  svg { width: 132px; height: 132px; margin-bottom: 26px; }
  h1 { margin: 0; font-size: 96px; line-height: 1; letter-spacing: -0.03em; }
  p { margin: 22px 0 0; font-size: 40px; line-height: 1.2; font-weight: 600; }
  .small { font-size: 27px; font-weight: 500; color: #ffd98c; }
</style>
<img class="photo" src="${photograph}" alt="">
<div class="shade"></div>
<div class="words">${fullIcon('rounded')}
  <h1>Twistopia</h1>
  <p>Build a theme park, then ride it.</p>
  <p class="small">Free to play in your browser</p>
</div>`;
