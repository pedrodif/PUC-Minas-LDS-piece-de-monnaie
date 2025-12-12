# Relatório de Refatoração #3

## Nome da Refatoração
Eliminar duplicação de lógica de criação de usuários entre AlunoService e EmpresaParceiraService

## Problema Encontrado

Os serviços `AlunoService` e `EmpresaParceiraService` tinham lógica duplicada na criação de usuários. Ambos faziam as mesmas coisas:

- Verificar se o username já existe
- Criar a entidade
- Setar os campos básicos (username, senha criptografada, nome)

A única diferença eram os campos específicos de cada tipo de usuário (CPF para aluno, CNPJ para empresa, etc.).

Isso gerava alguns problemas:

- Muito código repetido - se precisasse mudar como os usuários são criados, tinha que alterar em vários lugares
- Mais difícil de manter - qualquer mudança na lógica de criação precisava ser feita em múltiplos serviços
- Mais código para ler e entender
- Risco de inconsistências entre os serviços

## Trecho Antes

**AlunoService.create():**
```java
// Verificar se username já existe
if (usuarioRepository.existsByUsername(createAlunoDTO.getUsername())) {
    throw new IllegalArgumentException("Username já cadastrado: " + createAlunoDTO.getUsername());
}

// Criar aluno (que herda de Usuario)
Aluno aluno = new Aluno();
aluno.setUsername(createAlunoDTO.getUsername());
aluno.setSenha(passwordEncoder.encode(createAlunoDTO.getSenha()));
aluno.setNome(createAlunoDTO.getNome());
aluno.setCpf(createAlunoDTO.getCpf());
// ... outros campos específicos
```

**EmpresaParceiraService.create():**
```java
// Verificar se username já existe
if (usuarioRepository.existsByUsername(createEmpresaParceiraDTO.getUsername())) {
    throw new IllegalArgumentException("Username já cadastrado: " + createEmpresaParceiraDTO.getUsername());
}

// Criar empresa parceira (que herda de Usuario)
EmpresaParceira empresaParceira = new EmpresaParceira();
empresaParceira.setUsername(createEmpresaParceiraDTO.getUsername());
empresaParceira.setSenha(passwordEncoder.encode(createEmpresaParceiraDTO.getSenha()));
empresaParceira.setNome(createEmpresaParceiraDTO.getNome());
empresaParceira.setCnpj(createEmpresaParceiraDTO.getCnpj());
// ... outros campos específicos
```

## Trecho Depois

**Novo UsuarioService:**
```java
@Service
@RequiredArgsConstructor
public class UsuarioService {
    
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    
    public void validarUsernameUnico(String username) {
        if (usuarioRepository.existsByUsername(username)) {
            throw new IllegalArgumentException("Username já cadastrado: " + username);
        }
    }
    
    public void preencherCamposComuns(Usuario usuario, String username, String senha, String nome) {
        usuario.setUsername(username);
        usuario.setSenha(passwordEncoder.encode(senha));
        usuario.setNome(nome);
    }
}
```

**AlunoService.create() refatorado:**
```java
// Verificar se username já existe
usuarioService.validarUsernameUnico(createAlunoDTO.getUsername());

// Criar aluno (que herda de Usuario)
Aluno aluno = new Aluno();
usuarioService.preencherCamposComuns(aluno, createAlunoDTO.getUsername(), 
        createAlunoDTO.getSenha(), createAlunoDTO.getNome());

// Preencher campos específicos do aluno
aluno.setCpf(createAlunoDTO.getCpf());
// ... outros campos específicos
```

**EmpresaParceiraService.create() refatorado:**
```java
// Verificar se username já existe
usuarioService.validarUsernameUnico(createEmpresaParceiraDTO.getUsername());

// Criar empresa parceira (que herda de Usuario)
EmpresaParceira empresaParceira = new EmpresaParceira();
usuarioService.preencherCamposComuns(empresaParceira, createEmpresaParceiraDTO.getUsername(), 
        createEmpresaParceiraDTO.getSenha(), createEmpresaParceiraDTO.getNome());

// Preencher campos específicos da empresa parceira
empresaParceira.setCnpj(createEmpresaParceiraDTO.getCnpj());
// ... outros campos específicos
```

## Técnica Aplicada

Foi criado um novo serviço chamado `UsuarioService` que centraliza a lógica comum de criação de usuários. Isso é uma técnica chamada "Extract Class" (Extrair Classe) combinada com "Extract Method" (Extrair Método).

**O que foi feito:**
- Foi criado o `UsuarioService` com dois métodos utilitários:
  - `validarUsernameUnico()`: verifica se o username já está cadastrado
  - `preencherCamposComuns()`: preenche os campos comuns de qualquer usuário (username, senha criptografada, nome)
- Os serviços `AlunoService` e `EmpresaParceiraService` agora usam esses métodos utilitários
- Foi removida a dependência do `PasswordEncoder` dos serviços, já que agora está centralizada no `UsuarioService`
- Cada serviço agora foca apenas nos campos específicos do seu tipo de usuário

## Justificativa

Essa refatoração traz vários benefícios:

1. **Menos código duplicado**: A lógica de validação de username e preenchimento de campos comuns está em um único lugar. Se precisar mudar como os usuários são criados, é só alterar um serviço.

2. **Mais fácil de manter**: Qualquer mudança na forma como os usuários são criados precisa ser feita em um único lugar. Não precisa ficar alterando vários serviços.

3. **Mais fácil de adicionar novos tipos de usuário**: Se precisar adicionar um novo tipo de usuário (ex: Administrador), é só criar o serviço específico e usar os métodos do `UsuarioService` para a parte comum.

4. **Código mais limpo**: Os serviços ficaram mais focados. Fica claro que cada um cuida apenas dos campos específicos do seu tipo de usuário, enquanto a lógica comum está centralizada.

5. **Menos chance de bugs**: Como a lógica está centralizada, não tem risco de um serviço ter um comportamento diferente do outro por engano. Por exemplo, se a forma de criptografar senha mudar, todos os serviços vão usar a nova forma automaticamente.

6. **Separação de responsabilidades**: O `UsuarioService` cuida da lógica comum de usuários, enquanto cada serviço específico cuida apenas da sua parte.

Com essa mudança, o código ficou mais organizado e muito mais fácil de manter no futuro.

