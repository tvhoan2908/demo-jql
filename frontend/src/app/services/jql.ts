import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { JQLRequest, JQLResponse } from '../models';

@Injectable({
  providedIn: 'root',
})
export class Jql {
  private http = inject(HttpClient);
  apiUrl = "http://localhost:1323"

  executeQuery(request: JQLRequest): Observable<JQLResponse> {
    return this.http.post<JQLResponse>(`${this.apiUrl}/jql/execute`, request);
  }

  getFields(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/jql/fields`);
  }

  getSampleQueries(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/jql/sample-queries`);
  }
}
