import { ApplicationConfig } from '@angular/core';
import {
  provideRouter,
  withDisabledInitialNavigation,
} from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import { rotas } from './app.routes';

export const configuracaoAplicacao: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    provideRouter(rotas, withDisabledInitialNavigation()),
  ],
};
