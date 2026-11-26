package bo.edu.uajms.biblioteca.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.User;

import java.util.Collection;

public final class LibraryUserDetails extends User {
    private final int sessionVersion;

    public LibraryUserDetails(String username, String password, boolean enabled,
                              Collection<? extends GrantedAuthority> authorities, int sessionVersion) {
        super(username, password, enabled, true, true, true, authorities);
        this.sessionVersion = sessionVersion;
    }

    public int getSessionVersion() {
        return sessionVersion;
    }
}
