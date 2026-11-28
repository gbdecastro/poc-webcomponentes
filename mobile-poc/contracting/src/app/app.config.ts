import { ApplicationConfig } from '@angular/core';
import {
  provideRouter,
  withDisabledInitialNavigation,
} from '@angular/router';

import { rotas } from './app.routes';

export const configuracaoAplicacao: ApplicationConfig = {
  providers: [provideRouter(rotas, withDisabledInitialNavigation())],
};
