# Sistema de Gerenciamento de Frota - Firebase Edition

Sistema completo de gerenciamento de frota para controle de liberação de veículos, desenvolvido com React e Firebase.

## Tecnologias

- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Backend**: Firebase (Firestore + Authentication)
- **Autenticação**: Firebase Authentication (Email/Senha)
- **Banco de Dados**: Cloud Firestore

## Configuração do Firebase

### 1. Criar Projeto no Firebase

1. Acesse [Firebase Console](https://console.firebase.google.com/)
2. Clique em "Adicionar projeto"
3. Digite um nome para o projeto (ex: "frota-management")
4. Siga as instruções para criar o projeto

### 2. Configurar Authentication

1. No Firebase Console, vá em **Authentication** > **Sign-in method**
2. Clique em **Email/Senha**
3. Habilite a opção "Email/Senha"
4. Clique em "Salvar"

### 3. Configurar Firestore

1. No Firebase Console, vá em **Firestore Database**
2. Clique em "Criar banco de dados"
3. Escolha o modo de início (recomendado: modo de teste para desenvolvimento)
4. Selecione a localização do servidor

### 4. Obter Credenciais

1. No Firebase Console, vá em **Configurações do projeto** (ícone de engrenagem)
2. Role até "Seus apps" e clique em **</>** (Web)
3. Registre o app com um nome (ex: "frota-web")
4. Copie as credenciais do `firebaseConfig`

### 5. Configurar Variáveis de Ambiente

Crie um arquivo `.env` na pasta `frontend` com as credenciais:

```env
REACT_APP_FIREBASE_API_KEY=sua_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=seu_projeto.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=seu_projeto_id
REACT_APP_FIREBASE_STORAGE_BUCKET=seu_projeto.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=seu_sender_id
REACT_APP_FIREBASE_APP_ID=seu_app_id
```

### 6. Regras do Firestore

Configure as regras de segurança no Firestore:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Usuários autenticados podem ler/escrever
    match /vehicles/{vehicleId} {
      allow read, write: if request.auth != null;
    }
    
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    match /activity_logs/{logId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## Estrutura do Firestore

### Collection: `users`
```javascript
{
  name: string,
  email: string,
  role: 'admin' | 'programador' | 'soltador',
  createdAt: timestamp
}
```

### Collection: `vehicles`
```javascript
{
  numero: string,
  placa: string,
  tipo: string,
  ar_condicionado: boolean,
  carroceria: string,
  status: 'disponivel' | 'manutencao' | 'programado' | 'bloqueado',
  setor_atual: string | null,
  horario_programado: string | null,
  createdAt: timestamp,
  updatedAt: timestamp
}
```

### Collection: `activity_logs`
```javascript
{
  vehicle_id: string,
  vehicle_numero: string,
  vehicle_placa: string,
  action: 'CADASTRO' | 'ATUALIZAÇÃO' | 'STATUS' | 'EXCLUSÃO',
  details: string,
  user_id: string,
  user_name: string,
  timestamp: timestamp
}
```

## Criando Usuários

### Método 1: Firebase Console
1. Acesse Firebase Console > Authentication > Users
2. Clique em "Adicionar usuário"
3. Digite email e senha
4. Após criar, vá em Firestore > users
5. Crie um documento com o UID do usuário e defina o role

### Método 2: Primeiro Admin
O primeiro usuário que fizer login será criado automaticamente com role "soltador".
Para torná-lo admin:
1. Vá em Firebase Console > Firestore
2. Encontre o documento do usuário em `users/{uid}`
3. Edite o campo `role` para `admin`

## Funcionalidades

- ✅ Dashboard com estatísticas em tempo real
- ✅ Gestão de veículos em manutenção por setor
- ✅ Veículos programados com horário de saída
- ✅ CRUD completo de veículos
- ✅ Histórico de atividades com "registrado por..."
- ✅ Notificações de veículos liberados
- ✅ Controle de acesso por perfil (Admin, Programador, Soltador)

## Setores de Manutenção

- Elétrica
- Reformadora
- Ar Condicionado
- Pneus
- Lubrificação
- Funilaria
- Pintura

## Scripts

```bash
# Instalar dependências
cd frontend && yarn install

# Rodar em desenvolvimento
yarn start

# Build para produção
yarn build
```

## Suporte

Para dúvidas ou problemas, verifique:
- [Documentação Firebase](https://firebase.google.com/docs)
- [Documentação React](https://reactjs.org/docs)
