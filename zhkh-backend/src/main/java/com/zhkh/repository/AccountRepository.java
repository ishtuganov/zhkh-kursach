package com.zhkh.repository;

import com.zhkh.entity.Account;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface AccountRepository extends JpaRepository<Account, Long> {

    List<Account> findByHouse(String house);

    @Query("SELECT a FROM Account a WHERE " +
            "LOWER(a.address) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(a.ownerName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "CAST(a.id AS string) LIKE CONCAT('%', :search, '%')")
    List<Account> search(@Param("search") String search);
}