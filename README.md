# Sistema Car Wash

Sistema web para gestão de lavagens de automóveis, agendamentos e operações administrativas. A aplicação é formada por uma API REST desenvolvida com Spring Boot e por uma interface web estática desenvolvida com HTML, CSS e JavaScript.

O projeto permite que clientes encontrem estabelecimentos e serviços, consultem horários disponíveis e marquem visitas. Proprietários podem gerir os seus estabelecimentos, serviços e marcações. Administradores podem gerir utilizadores e consultar indicadores gerais do sistema.

## Índice

- [Funcionalidades](#funcionalidades)
- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Arquitetura](#arquitetura)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Perfis de utilizador](#perfis-de-utilizador)
- [Pré-requisitos](#pré-requisitos)
- [Configuração da base de dados](#configuração-da-base-de-dados)
- [Configuração do backend](#configuração-do-backend)
- [Configuração e execução do frontend](#configuração-e-execução-do-frontend)
- [Conta administrativa](#conta-administrativa)
- [API REST](#api-rest)
- [Fluxo de autenticação](#fluxo-de-autenticação)
- [Uploads de imagens](#uploads-de-imagens)
- [Testes e compilação](#testes-e-compilação)
- [Notas de segurança](#notas-de-segurança)
- [Problemas comuns](#problemas-comuns)

## Funcionalidades

### Clientes

- Criar conta como cliente.
- Entrar e sair da aplicação.
- Consultar lavagens disponíveis.
- Ver detalhes, localização, horário e serviços de uma lavagem.
- Consultar a disponibilidade de horários para uma data.
- Criar, consultar e cancelar marcações.
- Alterar dados do perfil, palavra-passe e avatar.

### Proprietários

- Criar conta como proprietário.
- Criar, editar, activar ou desactivar lavagens.
- Gerir fotografia da lavagem.
- Criar, editar, activar ou desactivar serviços.
- Definir preço e duração dos serviços.
- Consultar marcações dos estabelecimentos.
- Aceitar, rejeitar ou concluir marcações.

### Administradores

- Criar, editar, pesquisar e remover utilizadores.
- Alterar o estado activo dos utilizadores.
- Consultar resumo geral do sistema.
- Consultar facturação por mês.
- Consultar as lavagens com melhor desempenho.

## Tecnologias utilizadas

### Backend

- Java 21
- Spring Boot 4.2.0
- Spring Web MVC
- Spring Data JPA / Hibernate
- Spring Security
- JWT com JJWT 0.12.6
- Bean Validation
- PostgreSQL
- Maven Wrapper

### Frontend

- HTML5
- CSS3
- JavaScript moderno com módulos ES
- Fetch API
- `localStorage`

Não é necessário Node.js ou um gestor de pacotes para executar o frontend, desde que os ficheiros sejam servidos por um servidor HTTP.

## Arquitetura

O backend segue uma organização em camadas:

```text
Controller -> Service -> Repository -> PostgreSQL
                    |
                  DTO
```

- **Controllers** recebem as requisições HTTP e definem os endpoints.
- **DTOs** controlam os dados enviados e recebidos pela API.
- **Services** concentram as regras de negócio.
- **Repositories** encapsulam o acesso à base de dados com Spring Data JPA.
- **Models** representam as entidades persistidas.
- **Config** contém segurança JWT, CORS, uploads e criação do administrador inicial.

O frontend comunica com a API em `http://localhost:8080/api`. Depois do login, o token JWT é guardado no `localStorage` e enviado no cabeçalho `Authorization: Bearer <token>` das requisições protegidas.

## Estrutura do projeto

```text
.
├── README.md
├── carwash/
│   └── carwash/
│       ├── pom.xml
│       ├── mvnw.cmd
│       ├── mvnw
│       └── src/main/
│           ├── java/mz/uem/carwash/
│           │   ├── config/          # Segurança, JWT, CORS e uploads
│           │   ├── controllers/     # Endpoints REST
│           │   ├── dtos/            # Objetos de entrada e saída
│           │   ├── exceptions/      # Tratamento centralizado de erros
│           │   ├── models/          # Entidades JPA e enums
│           │   ├── repositories/    # Acesso a dados
│           │   └── services/        # Regras de negócio
│           └── resources/
│               └── application.properties
└── frontend/
    ├── *.html
    ├── css/
    └── js/
```

As entidades principais são:

| Entidade | Responsabilidade |
|---|---|
| `User` | Utilizadores, funções e estado da conta |
| `CarWash` | Estabelecimentos, horários e localização |
| `WashService` | Serviços disponíveis em cada lavagem |
| `Appointment` | Marcações de clientes |

As funções disponíveis são `ADMIN`, `PROPRIETARIO`, `CLIENTE` e `FUNCIONARIO`.

Os estados de uma marcação são `PENDENTE`, `ACEITE`, `REJEITADO`, `CANCELADO` e `CONCLUIDO`.

## Perfis de utilizador

| Perfil | Principais responsabilidades |
|---|---|
| `CLIENTE` | Consultar lavagens, verificar disponibilidade, criar marcações e gerir o próprio perfil |
| `PROPRIETARIO` | Gerir lavagens próprias, serviços, fotografias e marcações |
| `ADMIN` | Gerir utilizadores e consultar relatórios administrativos |
| `FUNCIONARIO` | Perfil reservado no modelo de utilizador; as permissões específicas ainda não têm endpoints dedicados |

## Pré-requisitos

- JDK 21 instalado e configurado no `JAVA_HOME`.
- PostgreSQL 13 ou posterior.
- Navegador moderno.
- Maven não é necessário para executar o projeto, pois o Maven Wrapper está incluído.

No Windows, confirme a versão do Java com:

```powershell
java -version
```

Confirme que o PostgreSQL está disponível com o serviço da base de dados activo e com acesso ao utilizador configurado.

## Configuração da base de dados

Por defeito, o backend tenta ligar à seguinte base de dados:

```text
Host: localhost
Porta: 5432
Base de dados: carwash
Utilizador: postgres
```

Crie a base de dados no PostgreSQL:

```sql
CREATE DATABASE carwash;
```

Se já tiver outra base de dados ou utilizador, altere as propriedades em `carwash/carwash/src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/carwash
spring.datasource.username=SEU_UTILIZADOR
spring.datasource.password=SUA_SENHA
```

O Hibernate está configurado com `spring.jpa.hibernate.ddl-auto=update`, pelo que cria ou atualiza as tabelas da aplicação automaticamente ao iniciar.

## Configuração do backend

A partir da raiz do repositório, execute:

```powershell
cd carwash\carwash
.\mvnw.cmd spring-boot:run
```

Também é possível compilar e executar o ficheiro gerado:

```powershell
.\mvnw.cmd clean package
java -jar target\carwash-0.0.1-SNAPSHOT.jar
```

A API iniciará normalmente em:

```text
http://localhost:8080
```

A configuração inclui o administrador inicial em `application.properties`. Ao iniciar a aplicação pela primeira vez, o `AdminSeed` cria essa conta caso ela ainda não exista.

## Configuração e execução do frontend

Entre na pasta do frontend e sirva os ficheiros por HTTP. Com Python instalado:

```powershell
cd frontend
python -m http.server 5500
```

Depois abra:

```text
http://localhost:5500/login.html
```

Como alternativa, use a extensão Live Server do VS Code. Abra a pasta `frontend`, clique com o botão direito em `login.html` e escolha **Open with Live Server**.

Não abra o HTML diretamente com `file://`, pois os módulos JavaScript e as chamadas HTTP podem ser bloqueados pelo navegador.

O frontend aceita requisições dos ambientes locais configurados no CORS do backend, incluindo portas em `localhost` e `127.0.0.1`.

## Conta administrativa

Na primeira execução, o sistema pode criar automaticamente um administrador com base nas propriedades `smartwash.admin.*`.

Altere os valores de nome, email e senha antes de executar o sistema em produção. Não mantenha credenciais reais ou valores de desenvolvimento dentro do repositório em ambientes partilhados.

## API REST

Todas as respostas e requisições JSON usam o formato `application/json`, excepto os endpoints de upload de ficheiros.

### Autenticação

| Método | Endpoint | Accesso | Descrição |
|---|---|---|---|
| `POST` | `/api/auth/register` | Público | Criar conta |
| `POST` | `/api/auth/login` | Público | Iniciar sessão |

Exemplo de registo:

```json
{
  "nome": "João Silva",
  "email": "joao@example.com",
  "senha": "SenhaSegura123",
  "telefone": "840000000",
  "role": "CLIENTE"
}
```

Exemplo de login:

```json
{
  "email": "joao@example.com",
  "senha": "SenhaSegura123"
}
```

O login e o registo devolvem:

```json
{
  "token": "<JWT>",
  "user": {}
}
```

### Utilizador

| Método | Endpoint | Accesso | Descrição |
|---|---|---|---|
| `GET` | `/api/users/me` | Autenticado | Consultar perfil |
| `PUT` | `/api/users/me` | Autenticado | Atualizar perfil |
| `POST` | `/api/users/me/avatar` | Autenticado | Enviar avatar |
| `DELETE` | `/api/users/me/avatar` | Autenticado | Remover avatar |
| `PUT` | `/api/users/me/password` | Autenticado | Alterar palavra-passe |

### Lavagens

| Método | Endpoint | Accesso | Descrição |
|---|---|---|---|
| `GET` | `/api/carwashes` | Autenticado | Listar lavagens activas |
| `GET` | `/api/carwashes/{id}` | Autenticado | Consultar uma lavagem |
| `GET` | `/api/carwashes/my` | Proprietário | Listar lavagens próprias |
| `POST` | `/api/carwashes` | Proprietário | Criar lavagem |
| `PUT` | `/api/carwashes/{id}` | Proprietário | Atualizar lavagem |
| `PATCH` | `/api/carwashes/{id}/toggle-active` | Proprietário | Activar ou desactivar |
| `DELETE` | `/api/carwashes/{id}` | Proprietário | Remover lavagem |
| `POST` | `/api/carwashes/{id}/photo` | Proprietário | Enviar fotografia |
| `DELETE` | `/api/carwashes/{id}/photo` | Proprietário | Remover fotografia |

### Serviços

Os serviços pertencem a uma lavagem e usam o prefixo `/api/carwashes/{carwashId}/services`.

| Método | Endpoint | Descrição |
|---|---|---|
| `GET` | `/api/carwashes/{carwashId}/services` | Listar serviços activos |
| `GET` | `/api/carwashes/{carwashId}/services/all` | Listar todos os serviços |
| `POST` | `/api/carwashes/{carwashId}/services` | Criar serviço |
| `PUT` | `/api/carwashes/{carwashId}/services/{id}` | Atualizar serviço |
| `PATCH` | `/api/carwashes/{carwashId}/services/{id}/toggle-active` | Alternar estado |
| `DELETE` | `/api/carwashes/{carwashId}/services/{id}` | Remover serviço |

### Marcações

| Método | Endpoint | Accesso | Descrição |
|---|---|---|---|
| `GET` | `/api/carwashes/{carwashId}/availability?servicoId={uuid}&date=YYYY-MM-DD` | Autenticado | Consultar horários disponíveis |
| `POST` | `/api/appointments` | Cliente | Criar marcação |
| `GET` | `/api/appointments/my` | Cliente | Consultar marcações próprias |
| `GET` | `/api/appointments/manage` | Proprietário | Gerir marcações |
| `PATCH` | `/api/appointments/{id}/cancel` | Cliente | Cancelar marcação |
| `PATCH` | `/api/appointments/{id}/accept` | Proprietário | Aceitar marcação |
| `PATCH` | `/api/appointments/{id}/reject` | Proprietário | Rejeitar marcação |
| `PATCH` | `/api/appointments/{id}/complete` | Proprietário | Concluir marcação |

### Administração

| Método | Endpoint | Descrição |
|---|---|---|
| `GET` | `/api/admin/users` | Listar utilizadores com filtros |
| `POST` | `/api/admin/users` | Criar utilizador |
| `PUT` | `/api/admin/users/{id}` | Atualizar utilizador |
| `PATCH` | `/api/admin/users/{id}/toggle-active` | Alternar estado do utilizador |
| `DELETE` | `/api/admin/users/{id}` | Remover utilizador |
| `GET` | `/api/admin/reports/overview` | Consultar resumo geral |
| `GET` | `/api/admin/reports/revenue-by-month?months=6` | Consultar facturação mensal |
| `GET` | `/api/admin/reports/top-carwashes?limit=5` | Consultar lavagens principais |

Os endpoints `/api/admin/**` exigem a função `ADMIN`.

## Fluxo de autenticação

1. O utilizador envia email e palavra-passe para `/api/auth/login`.
2. O backend valida os dados e gera um token JWT.
3. O frontend guarda o token e o utilizador no `localStorage`.
4. O frontend envia `Authorization: Bearer <token>` nas chamadas protegidas.
5. `JwtAuthFilter` valida o token antes da execução do controller.
6. `SecurityConfig` confirma se o utilizador possui a função necessária.
7. O logout remove o token e os dados do utilizador do `localStorage`.

Não é usado cookie de sessão no backend. A sessão entre requisições é controlada pelo JWT, com política `STATELESS`.

## Uploads de imagens

As fotografias das lavagens e os avatares são enviados com `multipart/form-data`.

```text
Parâmetro do ficheiro: file
Tamanho máximo: 5 MB por requisição
Pasta local: uploads/
URL pública: http://localhost:8080/uploads/<ficheiro>
```

O diretório pode ser alterado pela propriedade:

```properties
smartwash.upload.dir=uploads
```

O backend também expõe os ficheiros através do prefixo `/uploads/**`.

## Testes e compilação

Na pasta `carwash/carwash`, execute todos os testes Maven:

```powershell
.\mvnw.cmd test
```

Compile o pacote sem executar os testes:

```powershell
.\mvnw.cmd clean package -DskipTests
```

O projecto possui dependências de teste com JPA, Security, Validation e Web MVC, mas neste momento não foi encontrada uma pasta `src/test` no repositório. Recomenda-se adicionar testes unitários e de integração à medida que novas regras forem implementadas.

## Notas de segurança

Antes de publicar ou partilhar o projecto:

- substitua as credenciais reais existentes em `application.properties`;
- use variáveis de ambiente para senha da base de dados, segredo JWT e credenciais administrativas;
- gere uma chave JWT suficientemente longa e aleatória;
- não expresse o segredo JWT ou credenciais de administrador no frontend;
- use HTTPS em ambiente de produção;
- configure origens CORS específicas em vez de padrões locais;
- valide limites e tipos de ficheiro no servidor;
- configure políticas de base de dados e backups.

Exemplo conceptual de configuração por variáveis de ambiente no Spring:

```properties
spring.datasource.url=${DB_URL}
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}
jwt.secret=${JWT_SECRET}
jwt.expiration=${JWT_EXPIRATION}
smartwash.admin.email=${ADMIN_EMAIL}
smartwash.admin.senha=${ADMIN_PASSWORD}
```

## Problemas comuns

### O backend não inicia

- Confirme que o JDK é a versão 21.
- Confirme que PostgreSQL está ativo.
- Confirme que a base `carwash` existe.
- Confirme utilizador e senha em `application.properties`.
- Verifique se a porta `8080` não está ocupada.

### O frontend não consegue comunicar com a API

- Confirme que o backend está disponível em `http://localhost:8080`.
- Confirme que o frontend está sendo servido por HTTP.
- Confirme que o URL da API em `frontend/js/api.js` aponta para `http://localhost:8080/api`.
- Verifique se o navegador bloqueou CORS ou o cabeçalho `Authorization`.

### A sessão foi perdida

- Verifique se o token existe no `localStorage`.
- Inicie sessão novamente.
- Confirme que `jwt.expiration` ainda não expirou.

### As imagens não aparecem

- Confirme que o ficheiro foi guardado na pasta configurada em `smartwash.upload.dir`.
- Confirme que a API está a responder em `/uploads/<nome-do-ficheiro>`.
- Confirme que o tamanho do ficheiro não excede 5 MB.