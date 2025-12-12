package com.lab.piece_de_monnaie.service;

import com.lab.piece_de_monnaie.entity.Usuario;
import com.lab.piece_de_monnaie.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UsuarioService {
    
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    
    /**
     * Verifica se o username já está cadastrado e lança exceção se estiver
     * @param username Username a ser verificado
     * @throws IllegalArgumentException se o username já estiver cadastrado
     */
    public void validarUsernameUnico(String username) {
        if (usuarioRepository.existsByUsername(username)) {
            throw new IllegalArgumentException("Username já cadastrado: " + username);
        }
    }
    
    /**
     * Preenche os campos comuns de um usuário (username, senha criptografada e nome)
     * @param usuario Entidade de usuário a ser preenchida
     * @param username Username do usuário
     * @param senha Senha em texto plano (será criptografada)
     * @param nome Nome do usuário
     */
    public void preencherCamposComuns(Usuario usuario, String username, String senha, String nome) {
        usuario.setUsername(username);
        usuario.setSenha(passwordEncoder.encode(senha));
        usuario.setNome(nome);
    }
}

