import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';

import { OptionFormComponent } from './option-form.component';

describe('OptionFormComponent', () => {
  let component: OptionFormComponent;
  let fixture: ComponentFixture<OptionFormComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ OptionFormComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(OptionFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('OptionFormComponent.getRowOption (opción cargada de la API)', () => {
  const fb = new FormBuilder();
  const component = new OptionFormComponent(fb);

  ['radio', 'checkbox', 'grid'].forEach(type => {
    it(`una opción de ${type} sin rateCount produce un FormGroup válido`, () => {
      const group = fb.group(component.getRowOption(type, {id_option: 1, label: 'Sí', order: 1, points: 0}, 0) as any);
      expect(group.get('rateCount').value).toBe(10);
      expect(group.valid).toBe(true);
    });
  });

  it('en rango sin rateCount también es válido y conserva el rateCount existente', () => {
    expect(fb.group(component.getRowOption('range', {points: 5}) as any).valid).toBe(true);
    expect(fb.group(component.getRowOption('range', {points: 5, rateCount: 7}) as any).get('rateCount').value).toBe(7);
  });
});
