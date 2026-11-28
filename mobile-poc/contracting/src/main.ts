import 'zone.js';

import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';

import { ComponenteRaiz } from './app/app.component';
import { configuracaoAplicacao } from './app/app.config';

createApplication(configuracaoAplicacao).then((aplicacao) => {
  const elementoContratacao = createCustomElement(ComponenteRaiz, {
    injector: aplicacao.injector,
  });

  customElements.define('contratacao-fundos', elementoContratacao);
});
