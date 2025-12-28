import { TestBed } from '@angular/core/testing';

import { Jql } from './jql';

describe('Jql', () => {
  let service: Jql;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Jql);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
