# Relatório de Refatoração #1

## Nome da Refatoração
Tratamento de Erros HTTP no APIClient

## Problema Encontrado

O código do `APIClient.js` estava tentando converter todas as respostas para JSON sem verificar se a requisição deu certo. Isso gerava alguns problemas:

- Quando a API retornava erro (404, 500, etc.), o código tentava fazer parse do JSON mesmo assim e quebrava
- Os erros só apareciam no console, não chegavam para o usuário
- Ficava difícil saber o que tinha dado errado
- Podia causar bugs estranhos no frontend

## Trecho Antes

```javascript
getAll() {
    return fetch(this.url_base, this.HEADERS_DEFAULT)
        .then(response => response.json())
        .catch(error => console.error('getAll: ', error))
}

getById(id) {
    if (!id) {
        throw new Error('O ID é obrigatório.')
    }

    return fetch(`${this.url_base}/${id}`, this.HEADERS_DEFAULT)
        .then(response => response.json())
        .catch(error => console.error('getById: ', error))
}

put(id, data) {
    // ... validações ...
    return fetch(`${this.url_base}/${id}`, {
        method: 'PUT',
        ...this.HEADERS_JSON,
        body: JSON.stringify(data)
    }).then(response => response.json())
        .catch(error => console.error('put: ', error))
}

delete(id) {
    // ... validações ...
    return fetch(`${this.url_base}/${id}`, {
        method: 'DELETE',
        ...this.HEADERS_DEFAULT
    }).then(response => response.ok ? true : response.json())
        .catch(error => console.error('delete: ', error))
}

post(id, data, resource) {
    return fetch(`${this.url_base}${id ? `/${id}` : ''}${resource ? `/${resource}` : ''}`, {
        method: 'POST',
        ...this.HEADERS_JSON,
        ...(Object.keys(data).length > 0 ? { body: JSON.stringify(data) } : {})
    }).then(response => response.json())
        .catch(error => console.error('post: ', error))
}
```

## Trecho Depois

```javascript
/**
 * Trata a resposta HTTP de forma consistente, verificando o status e tratando erros
 * @param {Response} response - Resposta da requisição fetch
 * @param {boolean} returnBooleanOnSuccess - Se true, retorna true em caso de sucesso (útil para DELETE)
 * @returns {Promise<any>} - Dados parseados ou erro tratado
 */
async handleResponse(response, returnBooleanOnSuccess = false) {
    if (!response.ok) {
        let errorData;
        try {
            errorData = await response.json();
        } catch (e) {
            errorData = { error: `Erro ${response.status}: ${response.statusText}` };
        }
        throw new Error(errorData.error || JSON.stringify(errorData));
    }

    if (returnBooleanOnSuccess) {
        return true;
    }

    // Para respostas vazias (204 No Content), retorna null
    if (response.status === 204) {
        return null;
    }

    return await response.json();
}

getAll() {
    return fetch(this.url_base, this.HEADERS_DEFAULT)
        .then(response => this.handleResponse(response))
        .catch(error => {
            console.error('getAll: ', error);
            throw error;
        })
}

getById(id) {
    if (!id) {
        throw new Error('O ID é obrigatório.')
    }

    return fetch(`${this.url_base}/${id}`, this.HEADERS_DEFAULT)
        .then(response => this.handleResponse(response))
        .catch(error => {
            console.error('getById: ', error);
            throw error;
        })
}

put(id, data) {
    // ... validações ...
    return fetch(`${this.url_base}/${id}`, {
        method: 'PUT',
        ...this.HEADERS_JSON,
        body: JSON.stringify(data)
    }).then(response => this.handleResponse(response))
        .catch(error => {
            console.error('put: ', error);
            throw error;
        })
}

delete(id) {
    // ... validações ...
    return fetch(`${this.url_base}/${id}`, {
        method: 'DELETE',
        ...this.HEADERS_DEFAULT
    }).then(response => this.handleResponse(response, true))
        .catch(error => {
            console.error('delete: ', error);
            throw error;
        })
}

post(id, data, resource) {
    return fetch(`${this.url_base}${id ? `/${id}` : ''}${resource ? `/${resource}` : ''}`, {
        method: 'POST',
        ...this.HEADERS_JSON,
        ...(Object.keys(data).length > 0 ? { body: JSON.stringify(data) } : {})
    }).then(response => this.handleResponse(response))
        .catch(error => {
            console.error('post: ', error);
            throw error;
        })
}
```

## Técnica Aplicada

Foi criado um método auxiliar chamado `handleResponse()` que centraliza toda a lógica de tratamento de respostas HTTP. Isso é uma técnica chamada "Extract Method" (Extrair Método).

**O que foi feito:**
- Foi removida a duplicação de código - antes cada método tinha sua própria lógica de tratamento
- O novo método tem uma única responsabilidade: tratar respostas HTTP
- Os erros agora são propagados corretamente usando `throw`, então o código que usa o `APIClient` consegue tratar os erros direito

## Justificativa

Essa refatoração resolve alguns problemas importantes:

1. **Erros são tratados direito**: Agora o código verifica se a resposta foi bem-sucedida antes de tentar fazer parse. Isso evita erros silenciosos que ninguém percebia.

2. **Erros chegam até o usuário**: Os erros são lançados (`throw`) em vez de só aparecerem no console. Assim, o código que usa o `APIClient` (como o `Service.js`) consegue pegar o erro e mostrar uma mensagem pro usuário.

3. **Código mais consistente**: Todos os métodos agora usam a mesma lógica. Se um método funciona, os outros também vão funcionar da mesma forma.

4. **Suporte a diferentes tipos de resposta**: O método trata respostas vazias (204) e diferentes formatos de erro sem quebrar.

5. **Mais fácil de manter**: Se precisar mudar como os erros são tratados, é só mudar em um lugar. Não precisa ficar alterando vários métodos.

Com essa mudança, quando a API retornar um erro, o frontend recebe uma mensagem clara que pode ser mostrada pro usuário usando o sistema de notificações que já existe no projeto.


