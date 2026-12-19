package mz.uem.carwash.models;

import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

@Entity
@Table(name = "carwashes")
public class CarWash {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 150)
    private String nome;

    @Column(nullable = false, length = 255)
    private String endereco;

    @Column(length = 1000)
    private String descricao;

    @Column(length = 30)
    private String telefone;

    @Column(name = "foto_url", length = 500)
    private String fotoUrl;

    // Coordenadas (para o mapa — CU15, fase M9). Opcionais.
    private Double latitude;
    private Double longitude;

    // Horário operacional (CU24)
    @Column(name = "hora_abertura", nullable = false)
    private LocalTime horaAbertura;

    @Column(name = "hora_fecho", nullable = false)
    private LocalTime horaFecho;

    @Column(nullable = false)
    private boolean ativo = true;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dono_id", nullable = false)
    private User dono;

    @Column(name = "data_registo", nullable = false, updatable = false)
    private LocalDateTime dataRegisto = LocalDateTime.now();

    // ===== Helpers =====
    public boolean isDono(User user) {
        return dono != null && dono.getId().equals(user.getId());
    }

    // ===== Getters e Setters =====
    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }

    public String getEndereco() { return endereco; }
    public void setEndereco(String endereco) { this.endereco = endereco; }

    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }

    public String getTelefone() { return telefone; }
    public void setTelefone(String telefone) { this.telefone = telefone; }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }

    public LocalTime getHoraAbertura() { return horaAbertura; }
    public void setHoraAbertura(LocalTime horaAbertura) { this.horaAbertura = horaAbertura; }

    public LocalTime getHoraFecho() { return horaFecho; }
    public void setHoraFecho(LocalTime horaFecho) { this.horaFecho = horaFecho; }

    public boolean isAtivo() { return ativo; }
    public void setAtivo(boolean ativo) { this.ativo = ativo; }

    public User getDono() { return dono; }
    public void setDono(User dono) { this.dono = dono; }

    public LocalDateTime getDataRegisto() { return dataRegisto; }

    public void setDataRegisto(LocalDateTime dataRegisto) {
        this.dataRegisto = dataRegisto;
    }
    
    public String getFotoUrl() {
        return fotoUrl;
    }

    public void setFotoUrl(String fotoUrl) {
        this.fotoUrl = fotoUrl;
    }
}