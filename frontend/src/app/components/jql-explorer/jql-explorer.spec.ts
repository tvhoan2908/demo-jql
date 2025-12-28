import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JqlExplorer } from './jql-explorer';

describe('JqlExplorer', () => {
  let component: JqlExplorer;
  let fixture: ComponentFixture<JqlExplorer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JqlExplorer]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JqlExplorer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
