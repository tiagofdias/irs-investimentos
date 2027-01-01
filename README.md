# IRS Investimentos

Aplicação web gratuita que passa os relatórios fiscais das corretoras para os
anexos G e J da declaração Modelo 3 do IRS.

Os ficheiros são lidos no navegador e nunca saem do dispositivo.

> **Versão de teste.** Ainda não foi confirmada com relatórios reais. Compare
> todos os valores com os relatórios antes de entregar a declaração. Este
> projeto não substitui aconselhamento fiscal e não está ligado à Autoridade
> Tributária.

## O que faz

1. Lê o XML da declaração gravado no Portal das Finanças.
2. Lê os relatórios das corretoras em PDF e o histórico da Trading 212 em CSV.
3. Mostra cada linha com a sua origem, para verificar e corrigir.
4. Cria um novo XML para carregar no Portal.

| Corretora      | Quadros lidos                                          |
| -------------- | ------------------------------------------------------ |
| XTB            | Anexo J 8 A, 9.2 A e 9.2 B; Anexo G 13                 |
| Trade Republic | Anexo J 8 A, 9.2 A e 9.2 B; Anexo G 13                 |
| Trading 212    | Anexo J 8 A (PDF) e 9.2 A (histórico em CSV, com FIFO) |

Se a declaração já tiver vendas no quadro 9 do Anexo G, por exemplo
pré-preenchidas, a aplicação mostra-as para poder apagar as que pertencem ao
Anexo J. Enquanto uma venda ficar no Anexo G, a venda igual do relatório fica
excluída, para não ser declarada duas vezes.

Ano suportado: rendimentos de 2025. A aplicação recusa os outros anos.

## Development

Needs Node 22.18 or newer.

```bash
npm ci
npm run dev
npm test
npm run lint
npm run build
```

| Folder            | Purpose                                             |
| ----------------- | --------------------------------------------------- |
| `src/rules`       | Official tables, columns and codes for each year    |
| `src/brokers`     | One reader per broker                               |
| `src/declaration` | Reads and fills in the declaration's XML            |
| `src/domain`      | Amounts, FIFO, rows, and their validation           |
| `scripts`         | Daily check for changes to the official form        |
| `tests/schema`    | The tax authority's schema, used to test the output |

Never commit a real report or declaration. Use made-up figures in tests.

### Adding a tax year

A daily workflow compares the official form with the version in this repository
and opens an issue that lists the changed fields. When it does:

1. Read the new form, its instructions and the order that approves it.
2. Add `src/rules/income<year>.ts` and list it in `src/rules/index.ts`.
3. Run `npm run check:form -- --accept` to save the new official schema.
4. Add a declaration for that year to the tests.

## License

[MIT](LICENSE)
