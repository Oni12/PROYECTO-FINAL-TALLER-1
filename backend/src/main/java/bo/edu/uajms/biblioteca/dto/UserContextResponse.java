package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record UserContextResponse(
        ProfileResponse perfil,
        List<RoleResponse> roles
) {
}
