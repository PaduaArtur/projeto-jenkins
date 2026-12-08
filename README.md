# Relatório - Cobertura de Código no Pipeline Jenkins

## 1. Ferramenta utilizada

Foi utilizada a cobertura de código nativa do Node.js (`node --test --experimental-test-coverage`), que usa a coleta de cobertura do próprio motor V8.

O projeto já executava os testes com o runner nativo do Node (`node --test`) e a imagem do Jenkins possui apenas o `node`, sem o `npm`. Por isso essa opção foi escolhida: não foi necessário instalar nenhuma biblioteca nem alterar a imagem do Jenkins.

## 2. Alterações realizadas

| Arquivo | Alteração |
|---|---|
| `projeto/Jenkinsfile` | Novo stage `2. Cobertura de Código`, entre `1. Testes` e `3. Build da Imagem`. Os stages de build e deploy passaram a ser o 3 e o 4, sem outras mudanças. |
| `projeto/src/server.js` | O código que inicia o servidor foi movido para a função `start()`, exportada para poder ser testada. |
| `projeto/tests/horarios.test.js` | Mantidos os 5 testes originais e adicionados 4 testes: `/api/conflito` com parâmetros, `/api/conflito` sem parâmetros, página inicial e função `start()`. |
| `.gitignore` | Adicionada a pasta `projeto/coverage/`. |

Stage adicionado no Jenkinsfile:

```groovy
stage('2. Cobertura de Código') {
  steps {
    dir('projeto') {
      sh 'mkdir -p coverage'
      sh 'node --test --experimental-test-coverage --test-coverage-include="src/**" --test-coverage-lines=80 --test-coverage-functions=80 --test-coverage-branches=80 --test-reporter=spec --test-reporter-destination=stdout --test-reporter=spec --test-reporter-destination=coverage/relatorio-cobertura.txt --test-reporter=lcov --test-reporter-destination=coverage/lcov.info tests/*.test.js'
    }
  }
  post {
    always {
      archiveArtifacts artifacts: 'projeto/coverage/*', allowEmptyArchive: true
    }
  }
}
```

| Opção | Função |
|---|---|
| `--experimental-test-coverage` | Ativa a coleta de cobertura durante os testes. |
| `--test-coverage-include="src/**"` | Mede apenas o código da aplicação, sem contar os arquivos de teste. |
| `--test-coverage-lines=80` | Exige no mínimo 80% de linhas cobertas. |
| `--test-coverage-functions=80` | Exige no mínimo 80% de funções cobertas. |
| `--test-coverage-branches=80` | Exige no mínimo 80% de desvios condicionais cobertos. |
| `--test-reporter=spec` | Mostra o resultado no console e salva em `coverage/relatorio-cobertura.txt`. |
| `--test-reporter=lcov` | Gera o relatório `coverage/lcov.info`, formato padrão de cobertura. |
| `archiveArtifacts` | Guarda os relatórios no Jenkins, mesmo quando a cobertura falha. |

## 3. Como o build e o deploy são bloqueados

Quando alguma métrica fica abaixo de 80%, o comando `node --test` termina com código de saída 1. O Jenkins entende esse código como falha e marca o stage como falho. No pipeline declarativo, os stages seguintes não são executados e aparecem como `skipped due to earlier failure(s)`. Assim, o build da imagem e o deploy só acontecem quando a cobertura mínima é atingida.

## 4. Testes realizados

### 4.1 Cobertura abaixo de 80% (build #5)

Nesse build o pipeline já tinha o stage de cobertura, mas ainda com os 5 testes originais.

| Métrica | Resultado | Mínimo |
|---|---|---|
| Linhas | 35,62% | 80% |
| Desvios condicionais | 70,00% | 80% |
| Funções | 75,00% | 80% |

Resultado: o stage `2. Cobertura de Código` falhou e os stages `3. Build da Imagem` e `4. Deploy em Produção` foram pulados. A versão anterior da aplicação continuou no ar.

![Página do job](entrega/prints-abaixo-80/01-pagina-do-job.png)

![Página do build #5 com os artefatos](entrega/prints-abaixo-80/02-pagina-do-build.png)

![Console: cobertura abaixo de 80% e stages pulados](entrega/prints-abaixo-80/04-console-cobertura-e-stages-pulados.png)

![Relatório de cobertura do build #5](entrega/prints-abaixo-80/05-relatorio-de-cobertura.png)

### 4.2 Cobertura acima de 80% (build #6)

Nesse build foram enviados o `server.js` com a função `start()` e os 4 testes novos.

| Métrica | Resultado | Mínimo |
|---|---|---|
| Linhas | 97,44% | 80% |
| Desvios condicionais | 86,36% | 80% |
| Funções | 100,00% | 80% |

Resultado: os 9 testes passaram, a cobertura foi aprovada, a imagem `gestao-horarios-app:build-6` foi construída e o deploy foi concluído com o smoke test em `/health`.

![Página do job](entrega/prints-acima-80/01-pagina-do-job.png)

![Página do build #6 com os artefatos](entrega/prints-acima-80/02-pagina-do-build.png)

![Console: cobertura aprovada](entrega/prints-acima-80/04a-console-cobertura-aprovada.png)

![Console: build da imagem](entrega/prints-acima-80/04b-console-build-imagem.png)

![Console: deploy concluído](entrega/prints-acima-80/04c-console-deploy-concluido.png)

![Relatório de cobertura do build #6](entrega/prints-acima-80/05-relatorio-de-cobertura.png)

![Aplicação em produção em http://localhost:19091 com o build #6](entrega/prints-acima-80/06-aplicacao-em-producao.png)

![Health check em http://localhost:19091/health](entrega/prints-acima-80/07-health-check.png)

## 5. Arquivos da entrega

- `relatorio-cobertura-jenkins.pdf`: este relatório em PDF.
- `projeto/Jenkinsfile`: pipeline com o stage de cobertura.
- `projeto/src/server.js` e `projeto/tests/horarios.test.js`: código e testes alterados.
- `entrega/relatorio-cobertura/`: relatório gerado pelo Jenkins no build #6 (`relatorio-cobertura.txt` e `lcov.info`).
- `entrega/prints-abaixo-80/` e `entrega/prints-acima-80/`: prints das execuções. A saída completa do console de cada build está no arquivo `03-saida-do-console.png`.
