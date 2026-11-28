package com.example.demo.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

// REFERENCIA: copiar manualmente al paquete config del backend.
@Configuration
public class CorsConfig {

    @Bean
    public UrlBasedCorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origins}") String allowedOrigins
    ) {
        CorsConfiguration configuration = new CorsConfiguration();

        // Origen = esquema + host + puerto; sin ruta ni barra final.
        // localhost y 127.0.0.1 son orígenes diferentes.
        configuration.setAllowedOrigins(Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList());

        // Son los métodos que la API actual realmente implementa.
        configuration.setAllowedMethods(List.of("GET", "POST", "OPTIONS"));

        // Authorization contiene el JWT; Content-Type permite JSON.
        configuration.setAllowedHeaders(List.of(
                "Authorization", "Content-Type", "Accept"
        ));

        // Permite que JavaScript lea estas cabeceras de respuesta.
        configuration.setExposedHeaders(List.of("Location", "WWW-Authenticate"));

        // No usamos cookies: el token se adjunta explícitamente.
        configuration.setAllowCredentials(false);

        // El navegador puede conservar el permiso preflight por una hora.
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
