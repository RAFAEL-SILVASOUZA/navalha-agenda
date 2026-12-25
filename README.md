# Navalha — Agenda de Barbearia

PWA de demonstração, pensada para celulares. HTML, CSS e JavaScript nativos, sem bibliotecas ou banco de dados.

- Agenda semanal e seleção de data.
- Criação, edição e cancelamento de reservas pelo nome do cliente.
- Horários fixos das 08:00 às 20:00, em intervalos de 30 minutos.
- Prevenção de reservas duplicadas.
- Dados no localStorage do navegador (sem sincronização, login ou servidor).
- Após a primeira visita online, funciona offline. No iPhone, use Safari > Compartilhar > Adicionar à Tela de Início; no Android, o menu do Chrome > Instalar app.

## Executar localmente

```sh
python3 -m http.server 8080
```

Abra http://localhost:8080.

## Publicação

Em GitHub Pages, selecione **Settings → Pages → Deploy from a branch → main → / (root)**.
O conteúdo é estático; não há etapa de build.

> Protótipo para homologação. Os dados são exclusivos de cada navegador/perfil e não aparecem em outros aparelhos. Limpar os dados do site remove os agendamentos.
