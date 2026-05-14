package com.airpro.config;

import com.airpro.entity.Carrier;
import com.airpro.entity.Flight;
import com.airpro.entity.FlightSchedule;
import com.airpro.entity.FlightSeatInventory;
import com.airpro.entity.SeatCategory;
import com.airpro.entity.User;
import com.airpro.repository.CarrierRepository;
import com.airpro.repository.FlightRepository;
import com.airpro.repository.FlightScheduleRepository;
import com.airpro.repository.FlightSeatInventoryRepository;
import com.airpro.repository.SeatCategoryRepository;
import com.airpro.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner initDatabase(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            CarrierRepository carrierRepository,
            SeatCategoryRepository seatCategoryRepository,
            FlightRepository flightRepository,
            FlightScheduleRepository flightScheduleRepository,
            FlightSeatInventoryRepository flightSeatInventoryRepository) {
        return args -> {
            if (userRepository.findByEmail("admin@skyops.in").isEmpty()) {
                User admin = new User();
                admin.setName("Super Admin");
                admin.setEmail("admin@skyops.in");
                admin.setPassword(passwordEncoder.encode("admin123"));
                admin.setRole(User.Role.ADMIN);
                admin.setCategory(User.Category.REGULAR);
                admin.setCreatedAt(new Timestamp(System.currentTimeMillis()));

                userRepository.save(admin);
                System.out.println("✅ Super Admin account created (admin@skyops.in / admin123)");
            }

            if (carrierRepository.count() == 0) {
                List<Carrier> carriers = List.of(
                        createCarrier("AirPro Airlines", 5.0, true),
                        createCarrier("SkyLine Airways", 7.0, true),
                        createCarrier("AeroJet Express", 10.0, true)
                );
                carrierRepository.saveAll(carriers);
                System.out.println("✅ Default carriers seeded");
            }

            if (seatCategoryRepository.count() == 0) {
                List<SeatCategory> categories = List.of(
                        createSeatCategory(SeatCategory.Name.ECONOMY),
                        createSeatCategory(SeatCategory.Name.ECONOMY_PLUS),
                        createSeatCategory(SeatCategory.Name.BUSINESS)
                );
                seatCategoryRepository.saveAll(categories);
                System.out.println("✅ Default seat categories seeded");
            }

            List<String> cityCodes = List.of("DEL", "BOM", "BLR", "MAA", "CCU", "HYD", "PNQ", "AMD", "GOI", "IDR", "JAI");
            List<Carrier> carriers = carrierRepository.findAll();
            List<SeatCategory> categories = seatCategoryRepository.findAll();

            if (flightRepository.count() == 0) {
                System.out.println("🔧 No flights found, seeding default flight routes...");
            }

            List<Flight> existingFlights = flightRepository.findAll();
            var flightLookup = new java.util.HashMap<String, Flight>();
            for (Flight existingFlight : existingFlights) {
                flightLookup.put(existingFlight.getOrigin() + "_" + existingFlight.getDestination(), existingFlight);
            }

            List<Flight> flightsToCreate = new ArrayList<>();
            int carrierIndex = existingFlights.size();
            for (int i = 0; i < cityCodes.size(); i++) {
                for (int j = 0; j < cityCodes.size(); j++) {
                    if (i == j) {
                        continue;
                    }
                    String routeKey = cityCodes.get(i) + "_" + cityCodes.get(j);
                    if (!flightLookup.containsKey(routeKey)) {
                        Flight flight = new Flight();
                        flight.setFlightNumber(String.format("AP%03d", flightLookup.size() + flightsToCreate.size() + 1));
                        flight.setCarrier(carriers.get(carrierIndex % carriers.size()));
                        flight.setOrigin(cityCodes.get(i));
                        flight.setDestination(cityCodes.get(j));
                        flight.setBasePrice(1000.0 + (i + j) * 50.0);
                        flight.setRefundAllowed(true);
                        flightsToCreate.add(flight);
                        carrierIndex++;
                    }
                }
            }

            if (!flightsToCreate.isEmpty()) {
                flightRepository.saveAll(flightsToCreate);
                System.out.println("✅ Default missing flight routes seeded: " + flightsToCreate.size());
            }

            List<Flight> allFlights = flightRepository.findAll();
            List<Flight> flightsToUpdate = new ArrayList<>();
            for (Flight flight : allFlights) {
                if (flight.getBasePrice() < 1000) {
                    int i = cityCodes.indexOf(flight.getOrigin());
                    int j = cityCodes.indexOf(flight.getDestination());
                    double newPrice = 1000.0 + (i + j) * 50.0;
                    flight.setBasePrice(newPrice);
                    flightsToUpdate.add(flight);
                }
            }
            if (!flightsToUpdate.isEmpty()) {
                flightRepository.saveAll(flightsToUpdate);
                System.out.println("✅ Updated " + flightsToUpdate.size() + " flight prices to 1000s range");
            }

            allFlights = flightRepository.findAll();
            LocalDate currentDate = LocalDate.now();
            List<FlightSchedule> schedulesToCreate = new ArrayList<>();

            for (Flight flight : allFlights) {
                var existingDates = new java.util.HashSet<LocalDate>();
                List<FlightSchedule> existingSchedules = flightScheduleRepository.findByFlightId(flight.getId());
                for (FlightSchedule schedule : existingSchedules) {
                    existingDates.add(schedule.getTravelDate());
                }

                for (int dayOffset = 0; dayOffset < 7; dayOffset++) {
                    LocalDate travelDate = currentDate.plusDays(dayOffset);
                    if (!existingDates.contains(travelDate)) {
                        FlightSchedule schedule = new FlightSchedule();
                        schedule.setFlight(flight);
                        schedule.setTravelDate(travelDate);

                        int routeIndex = Math.abs(flight.getOrigin().hashCode() + flight.getDestination().hashCode());
                        int departureHour = 6 + (routeIndex % 10);
                        schedule.setDepartureTime(LocalTime.of(departureHour, 0));
                        schedule.setArrivalTime(LocalTime.of((departureHour + 3) % 24, 0));

                        schedulesToCreate.add(schedule);
                    }
                }
            }

            if (!schedulesToCreate.isEmpty()) {
                List<FlightSchedule> savedSchedules = flightScheduleRepository.saveAll(schedulesToCreate);
                System.out.println("✅ Default missing schedules seeded: " + savedSchedules.size());

                List<FlightSeatInventory> inventoriesToCreate = new ArrayList<>();
                for (FlightSchedule schedule : savedSchedules) {
                    for (SeatCategory category : categories) {
                        FlightSeatInventory inventory = new FlightSeatInventory();
                        inventory.setFlightSchedule(schedule);
                        inventory.setSeatCategory(category);
                        inventory.setTotalSeats(category.getName() == SeatCategory.Name.BUSINESS ? 20 : category.getName() == SeatCategory.Name.ECONOMY_PLUS ? 40 : 100);
                        inventory.setAvailableSeats(inventory.getTotalSeats());

                        double multiplier = category.getName() == SeatCategory.Name.BUSINESS ? 1.7 : category.getName() == SeatCategory.Name.ECONOMY_PLUS ? 1.25 : 1.0;
                        inventory.setPrice(schedule.getFlight().getBasePrice() * multiplier);
                        inventoriesToCreate.add(inventory);
                    }
                }

                if (!inventoriesToCreate.isEmpty()) {
                    flightSeatInventoryRepository.saveAll(inventoriesToCreate);
                    System.out.println("✅ Default inventory seeded for new schedules: " + inventoriesToCreate.size());
                }
            }

            List<FlightSchedule> allSchedules = flightScheduleRepository.findAll();
            for (FlightSchedule schedule : allSchedules) {
                if (flightSeatInventoryRepository.findByFlightScheduleId(schedule.getId()).isEmpty()) {
                    List<FlightSeatInventory> inventoriesToCreate = new ArrayList<>();
                    for (SeatCategory category : categories) {
                        FlightSeatInventory inventory = new FlightSeatInventory();
                        inventory.setFlightSchedule(schedule);
                        inventory.setSeatCategory(category);
                        inventory.setTotalSeats(category.getName() == SeatCategory.Name.BUSINESS ? 20 : category.getName() == SeatCategory.Name.ECONOMY_PLUS ? 40 : 100);
                        inventory.setAvailableSeats(inventory.getTotalSeats());

                        double multiplier = category.getName() == SeatCategory.Name.BUSINESS ? 1.7 : category.getName() == SeatCategory.Name.ECONOMY_PLUS ? 1.25 : 1.0;
                        inventory.setPrice(schedule.getFlight().getBasePrice() * multiplier);
                        inventoriesToCreate.add(inventory);
                    }
                    flightSeatInventoryRepository.saveAll(inventoriesToCreate);
                }
            }
        };
    }

    private Carrier createCarrier(String name, Double discountPercentage, Boolean refundAllowed) {
        Carrier carrier = new Carrier();
        carrier.setName(name);
        carrier.setDiscountPercentage(discountPercentage);
        carrier.setRefundAllowed(refundAllowed);
        return carrier;
    }

    private SeatCategory createSeatCategory(SeatCategory.Name name) {
        SeatCategory category = new SeatCategory();
        category.setName(name);
        return category;
    }
}
