// Plays a list of ops onto the field one frame at a time. An op that spans several frames is
// redrawn from a snapshot of what lay under it, at its current progress.
// Entries can also be { cue: fn } (called when reached: camera moves, gel changes) and
// { wait: n } (n frames where the hands rest).
export class Player {
  constructor(field, ops) { this.F = field; this.ops = ops; this.k = 0; this.sub = 0; this.snap = null; this.frame = 0; this.waitLeft = 0; }
  get done() { return this.k >= this.ops.length && this.waitLeft <= 0; }
  step() {
    const F = this.F;
    this.frame++;
    if (this.waitLeft > 0) { this.waitLeft--; return; }
    while (!this.done) {
      const e = this.ops[this.k];
      if (e.cue) { e.cue(this.frame); this.k++; continue; }
      if (e.wait) { this.k++; this.waitLeft = e.wait - 1; return; }
      if (!e.poses) { e.apply(F, 1); this.k++; continue; }
      if (this.sub === 0 && e.poses > 1) this.snap = F.snap(F.box(...e.bbox));
      else if (this.sub > 0) F.restore(this.snap);
      this.sub++;
      e.apply(F, this.sub / e.poses);
      if (this.sub >= e.poses) { this.k++; this.sub = 0; this.snap = null; }
      return;
    }
  }
}
