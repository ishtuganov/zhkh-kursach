package com.zhkh.repository;

import com.zhkh.entity.Charge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface ChargeRepository extends JpaRepository<Charge, Long> {

    List<Charge> findByAccountId(Long accountId);

    List<Charge> findByAccountIdAndPeriod(Long accountId, String period);

    List<Charge> findByPeriod(String period);

    @Query("SELECT c FROM Charge c JOIN c.account a WHERE " +
            "c.period = :period AND a.house = :house")
    List<Charge> findByPeriodAndHouse(@Param("period") String period,
                                      @Param("house") String house);

    void deleteByAccountIdAndPeriod(Long accountId, String period);

    void deleteByPeriod(String period);
}