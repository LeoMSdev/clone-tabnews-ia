# clone-tabnews-ia

Implementação do https://tabnews.com.br para o https://curso.dev utilizando agentes de IA

## Testes

- `npm test`: testes unitários com Vitest.
- `npm run test:e2e`: faz o build, sobe o servidor de produção, verifica que a home retorna 200 com "Em Construção" e que um endereço inexistente retorna 404, e desliga o servidor ao final.
