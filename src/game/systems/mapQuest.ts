import type Phaser from 'phaser';
import { assembling,journey } from '../../domain/journey';
import { objective,localFragment } from '../../domain/objective';
import { distance,type Point } from '../../domain/geometry';
import { canTravel } from '../../domain/collisions';
import { settings } from '../../content/prototype-settings';
import type { Navigation } from '../../domain/navigation';
import type { Save } from '../../domain/inventory';
import type { Passage } from '../../domain/passages';
import type { Adventure } from '../../ui/adventure';
import { QuestGuide } from './questGuide';

export class MapQuest {
  private readonly guide:QuestGuide;
  private readonly marker:Phaser.GameObjects.Container;
  private save?:Save;
  private fragment:ReturnType<typeof localFragment>;
  private near=false;
  private busy=false;
  private target:Point|undefined;
  private followsZa=false;

  constructor(private readonly scene:Phaser.Scene, private readonly nav:Navigation,
    private readonly adventure:Adventure, private readonly exits:()=>Passage[],
    private readonly za:()=>Point|undefined,private readonly apply:(s:Save)=>void,
    private readonly puzzle:()=>void) {
    this.guide=new QuestGuide(scene,nav);
    const disc=scene.add.circle(0,0,34,0x69410e).setStrokeStyle(5,0xffde53);
    const image=scene.add.image(0,0,'quest.paper').setDisplaySize(50,50);
    const spark=scene.add.text(20,-44,'✦',{color:'#ffed66',fontSize:'30px',stroke:'#6f3800',strokeThickness:4});
    this.marker=scene.add.container(0,0,[disc,image,spark]).setDepth(9200).setVisible(false);
  }

  sync(s:Save) {
    this.save=s;
    this.fragment=localFragment(journey(s),this.nav.world.id);
    this.marker.setVisible(!!this.fragment);
    if (this.fragment) this.marker.setPosition(this.fragment.x,this.fragment.y-60);
    const target=this.destination();
    this.followsZa=!!target && "resident" in target;
    this.target=target;
  }

  destination() {
    if (!this.save) return;
    const pos=this.za();
    return objective(journey(this.save),this.nav.world.id,this.exits(),
      pos ? {x:pos.x,y:pos.y,id:'za',resident:'za',name:'Za'} : undefined);
  }

  tap(p:Point) {
    const f=this.fragment;
    if (f && (distance(p,this.marker)<45 || distance(p,f)<35)) {
      this.near=false;
      return this.destination();
    }
  }

  update(now:number,p:Point,active:boolean) {
    const f=this.fragment;
    this.marker.setVisible(active && !!f);
    if (this.followsZa) this.target=this.za();
    this.guide.update(now,p,active?this.target:undefined);
    if (!active || !f || this.busy || !this.save) return;
    if (distance(p,f)>80) this.near=false;
    if (!this.near && distance(p,f)<42 && canTravel(p,f,this.nav.world,settings.footprint)) {
      this.near=this.busy=true;
      void this.collect(this.save,f.id);
    }
  }

  private async collect(save:Save,id:string) {
    try {
      const result=await this.adventure.run(save,{fragment:id});
      if (!this.scene.sys.isActive()) return;
      this.apply(result.save);
      if (result.earned && assembling(journey(result.save))) this.puzzle();
    } catch {
      document.querySelector('#destination-feedback')!.textContent='Touche le morceau pour réessayer.';
    } finally { this.busy=false; }
  }
}
