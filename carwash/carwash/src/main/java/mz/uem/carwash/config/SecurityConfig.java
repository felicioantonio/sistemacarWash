package mz.uem.carwash.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/api/auth/**").permitAll()
                        .requestMatchers("/api/ping").permitAll()
                        .requestMatchers("/uploads/**").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")

                        // Appointments
                        .requestMatchers(HttpMethod.POST, "/api/appointments").hasRole("CLIENTE")
                        .requestMatchers(HttpMethod.GET, "/api/appointments/my").hasRole("CLIENTE")
                        .requestMatchers(HttpMethod.GET, "/api/appointments/manage").hasRole("PROPRIETARIO")
                        .requestMatchers(HttpMethod.PATCH, "/api/appointments/*/cancel").hasRole("CLIENTE")
                        .requestMatchers(HttpMethod.PATCH, "/api/appointments/*/accept").hasRole("PROPRIETARIO")
                        .requestMatchers(HttpMethod.PATCH, "/api/appointments/*/reject").hasRole("PROPRIETARIO")
                        .requestMatchers(HttpMethod.PATCH, "/api/appointments/*/complete").hasRole("PROPRIETARIO")

                        // Reviews
                        .requestMatchers(HttpMethod.POST, "/api/appointments/*/review").hasRole("CLIENTE")
                        .requestMatchers(HttpMethod.PATCH, "/api/reviews/*/reply").hasRole("PROPRIETARIO")
                        .requestMatchers(HttpMethod.GET, "/api/reviews/manage").hasRole("PROPRIETARIO")

                        // Payments
                        .requestMatchers(HttpMethod.POST, "/api/appointments/*/pay").hasRole("CLIENTE")
                        .requestMatchers(HttpMethod.GET, "/api/payments/my").hasRole("CLIENTE")
                        .requestMatchers("/api/payments/**").authenticated()

                        // CarWash
                        .requestMatchers(HttpMethod.POST, "/api/carwashes/**").hasRole("PROPRIETARIO")
                        .requestMatchers(HttpMethod.PUT, "/api/carwashes/**").hasRole("PROPRIETARIO")
                        .requestMatchers(HttpMethod.PATCH, "/api/carwashes/**").hasRole("PROPRIETARIO")
                        .requestMatchers(HttpMethod.DELETE, "/api/carwashes/**").hasRole("PROPRIETARIO")
                        .requestMatchers("/api/carwashes/**").authenticated()

                        .anyRequest().authenticated())
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
    
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(List.of(
                "http://localhost:*",
                "http://127.0.0.1:*"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}