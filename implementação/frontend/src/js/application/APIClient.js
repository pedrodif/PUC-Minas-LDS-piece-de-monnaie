import { Session } from "../middleware/Session.js"

export class APIClient {
    constructor(endpoint) {
        this.token = Session.tokenProvider().value

        this.HEADERS_DEFAULT = {
            headers: {
                'Accept': 'application/json',
                ...(this.token ? { 'Authorization': `Bearer ${this.token}` } : {})
            }
        }

        this.HEADERS_JSON = {
            headers: {
                ...this.HEADERS_DEFAULT.headers,
                'Content-Type': 'application/json',
            }
        }

        this.url_base = `http://localhost:8081${endpoint}`
    }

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
        if (!id) {
            throw new Error('O ID é obrigatório.')
        }

        if (!data) {
            throw new Error('É necessário fornecer os dados para envio.')
        }

        return fetch(`${this.url_base}/${id}`,
            {
                method: 'PUT',
                ...this.HEADERS_JSON,
                body: JSON.stringify(data)
            }
        ).then(response => this.handleResponse(response))
            .catch(error => {
                console.error('put: ', error);
                throw error;
            })
    }

    delete(id) {
        if (!id) {
            throw new Error('O ID é obrigatório.')
        }

        return fetch(`${this.url_base}/${id}`,
            {
                method: 'DELETE',
                ...this.HEADERS_DEFAULT
            }
        ).then(response => this.handleResponse(response, true))
            .catch(error => {
                console.error('delete: ', error);
                throw error;
            })
    }

    post(id, data, resource) {
        return fetch(`${this.url_base}${id ? `/${id}` : ''}${resource ? `/${resource}` : ''}`,
            {
                method: 'POST',
                ...this.HEADERS_JSON,
                ...(Object.keys(data).length > 0 ? { body: JSON.stringify(data) } : {})
            }
        ).then(response => this.handleResponse(response))
            .catch(error => {
                console.error('post: ', error);
                throw error;
            })
    }
}