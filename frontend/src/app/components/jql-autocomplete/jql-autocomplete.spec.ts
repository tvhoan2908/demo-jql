import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JqlAutocomplete } from './jql-autocomplete';

describe('JqlAutocomplete', () => {
  let component: JqlAutocomplete;
  let fixture: ComponentFixture<JqlAutocomplete>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JqlAutocomplete]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JqlAutocomplete);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
