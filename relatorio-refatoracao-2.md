# Relatório de Refatoração #2

## Nome da Refatoração
Eliminar duplicação de código no GlobalExceptionHandler

## Problema Encontrado

O `GlobalExceptionHandler.java` tinha vários métodos que faziam exatamente a mesma coisa: criar um HashMap, colocar a mensagem da exceção e retornar um ResponseEntity com um status HTTP. A única diferença entre eles era o status HTTP usado.

Isso gerava alguns problemas:

- Muito código repetido - se precisasse mudar como os erros são formatados, tinha que alterar em vários lugares
- Mais difícil de manter - qualquer mudança precisava ser feita em múltiplos métodos
- Mais código para ler e entender
- Risco de inconsistências entre os métodos

## Trecho Antes

```java
@ExceptionHandler(ResourceNotFoundException.class)
public ResponseEntity<Map<String, String>> handleResourceNotFoundException(ResourceNotFoundException ex) {
    Map<String, String> error = new HashMap<>();
    error.put("error", ex.getMessage());
    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(error);
}

@ExceptionHandler(SaldoInvalidoException.class)
public ResponseEntity<Map<String, String>> handleSaldoInvalidoException(SaldoInvalidoException ex) {
    Map<String, String> error = new HashMap<>();
    error.put("error", ex.getMessage());
    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
}

@ExceptionHandler(UsernameNotFoundException.class)
public ResponseEntity<Map<String, String>> handleUsernameNotFoundException(UsernameNotFoundException ex) {
    Map<String, String> error = new HashMap<>();
    error.put("error", ex.getMessage());
    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(error);
}

@ExceptionHandler(IllegalArgumentException.class)
public ResponseEntity<Map<String, String>> handleIllegalArgumentException(IllegalArgumentException ex) {
    Map<String, String> error = new HashMap<>();
    error.put("error", ex.getMessage());
    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
}
```

## Trecho Depois

```java
/**
 * Método genérico para tratar exceções simples que retornam apenas uma mensagem de erro
 * @param ex Exceção a ser tratada
 * @param status Status HTTP a ser retornado
 * @return ResponseEntity com o erro formatado
 */
private ResponseEntity<Map<String, String>> buildErrorResponse(Exception ex, HttpStatus status) {
    Map<String, String> error = new HashMap<>();
    error.put("error", ex.getMessage());
    return ResponseEntity.status(status).body(error);
}

@ExceptionHandler(ResourceNotFoundException.class)
public ResponseEntity<Map<String, String>> handleResourceNotFoundException(ResourceNotFoundException ex) {
    return buildErrorResponse(ex, HttpStatus.NOT_FOUND);
}

@ExceptionHandler(SaldoInvalidoException.class)
public ResponseEntity<Map<String, String>> handleSaldoInvalidoException(SaldoInvalidoException ex) {
    return buildErrorResponse(ex, HttpStatus.BAD_REQUEST);
}

@ExceptionHandler(UsernameNotFoundException.class)
public ResponseEntity<Map<String, String>> handleUsernameNotFoundException(UsernameNotFoundException ex) {
    return buildErrorResponse(ex, HttpStatus.NOT_FOUND);
}

@ExceptionHandler(IllegalArgumentException.class)
public ResponseEntity<Map<String, String>> handleIllegalArgumentException(IllegalArgumentException ex) {
    return buildErrorResponse(ex, HttpStatus.BAD_REQUEST);
}
```

## Técnica Aplicada

Foi criado um método privado chamado `buildErrorResponse()` que centraliza a lógica de construção da resposta de erro. Isso é uma técnica chamada "Extract Method" (Extrair Método).

**O que foi feito:**
- Foi removida a duplicação de código - antes cada método tinha sua própria lógica de criar o HashMap e montar a resposta
- O novo método recebe a exceção e o status HTTP como parâmetros
- Os métodos de tratamento de exceção agora apenas chamam o método genérico com os parâmetros corretos
- O código ficou mais enxuto e fácil de entender

## Justificativa

Essa refatoração traz vários benefícios:

1. **Menos código duplicado**: A lógica de criar a resposta de erro está em um único lugar. Se precisar mudar como os erros são formatados, é só alterar um método.

2. **Mais fácil de manter**: Qualquer mudança na forma como os erros são tratados precisa ser feita em um único lugar. Não precisa ficar alterando vários métodos.

3. **Mais fácil de adicionar novos tratamentos**: Se precisar adicionar um novo tipo de exceção, é só criar um método que chama `buildErrorResponse()` com o status HTTP correto.

4. **Código mais limpo**: Os métodos ficaram bem menores e mais fáceis de ler. Fica claro que todos fazem a mesma coisa, só mudando o status HTTP.

5. **Menos chance de bugs**: Como a lógica está centralizada, não tem risco de um método ter um comportamento diferente dos outros por engano.

Com essa mudança, o código ficou mais organizado e muito mais fácil de manter no futuro.

