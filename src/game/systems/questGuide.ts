import Phaser from 'phaser';
import { distance, type Point } from '../../domain/geometry';
import { canTravel } from '../../domain/collisions';
import { settings } from '../../content/prototype-settings';
import type { Navigation } from '../../domain/navigation';

// Guidage visuel uniquement. Recalcul après déplacement, jamais de commande de marche.
export class QuestGuide {
  private readonly arrow:Phaser.GameObjects.Graphics;
  private origin?:Point;
  private last?:Point;
  private waypoint?:Point;
  private next=0;

  constructor(scene:Phaser.Scene,private readonly nav:Navigation) {
    this.arrow=scene.add.graphics().setDepth(9400).setVisible(false);
    const points=[[-15,-6],[0,-6],[0,-14],[19,0],[0,14],[0,6],[-15,6]]
      .map(([x,y])=>new Phaser.Math.Vector2(x,y));
    this.arrow.fillStyle(0xffcc26).fillPoints(points,true).lineStyle(4,0x633704).strokePoints(points,true)
      .lineStyle(2,0xfff6ac).lineBetween(-12,-3,3,-3);
  }

  update(now:number,p:Point,target?:Point) {
    this.arrow.setVisible(false);
    if (!target || distance(p,target)<58) return;
    if (!this.last || distance(target,this.last)>24 ||
        (now>=this.next && (!this.origin || distance(this.origin,p)>32 || !this.waypoint || distance(p,this.waypoint)<24))) {
      this.next=now+240;
      this.origin={...p};
      this.last={...target};
      const route=this.nav.findPath(p,target,settings.navigation.fallbackRadius);
      delete this.waypoint;
      if (route.path[1]) this.waypoint=route.path[1];
    }
    const w=this.waypoint;
    if (!w || !canTravel(p,w,this.nav.world,settings.footprint)) return;
    const angle=Math.atan2(w.y-p.y,w.x-p.x);
    this.arrow.setPosition(p.x+56*Math.cos(angle),p.y-30+58*Math.sin(angle)).setRotation(angle).setVisible(true);
  }
}
