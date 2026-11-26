package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record ActiveRoleResponse(RoleResponse rolActivo, List<MenuResponse> menus) {
}
