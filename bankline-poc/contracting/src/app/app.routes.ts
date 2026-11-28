import { Routes } from '@angular/router';

export const rotas: Routes = [
  {
    path: 'erro',
    loadComponent: () =>
      import('./paginas/erro-generico/erro-generico.page').then(
        (modulo) => modulo.PaginaErroGenerico,
      ),
  },
  {
    path: '',
    loadComponent: () =>
      import('./paginas/contratacao/contratacao.page').then(
        (modulo) => modulo.PaginaContratacao,
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
